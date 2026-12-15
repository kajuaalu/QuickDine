import { Response } from "express";
import { AuthRequest } from "../middlewares/auth.js";
import { Booking } from "../models/Booking.js";
import { Payment } from "../models/Payment.js";
import Restaurant from "../models/Restaurant.js";

const KHALTI_BASE_URL = (process.env.KHALTI_BASE_URL || "https://dev.khalti.com/api/v2").replace(/\/$/, "");

function getKhaltiSecret() {
  return process.env.KHALTI_SECRET_KEY || "";
}

function ensureKhaltiConfigured() {
  if (!getKhaltiSecret()) {
    const err: any = new Error("Khalti sandbox is not configured. Set KHALTI_SECRET_KEY in server/.env.");
    err.status = 503;
    throw err;
  }
}

function computeBookingAmountPaisa(guests: number) {
  // Demo reservation fee: NPR 100 per guest (10000 paisa). Transparent and easy to verify.
  const feePerGuestNpr = 100;
  return Math.max(1, guests) * feePerGuestNpr * 100;
}

async function khaltiRequest(path: string, body: unknown) {
  ensureKhaltiConfigured();
  const res = await fetch(`${KHALTI_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Key ${getKhaltiSecret()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.detail || data?.message || data?.error_key || `Khalti request failed (${res.status})`;
    const err: any = new Error(typeof msg === "string" ? msg : "Khalti request failed");
    err.status = 502;
    err.details = data;
    throw err;
  }
  return data;
}

// POST /api/payments/khalti/initiate
export const initiateKhaltiPayment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }
    const { bookingId } = req.body || {};
    if (!bookingId) {
      res.status(400).json({ message: "bookingId is required" });
      return;
    }

    const booking = await Booking.findById(bookingId).populate("restaurant", "name");
    if (!booking) {
      res.status(404).json({ message: "Booking not found" });
      return;
    }
    if (booking.user.toString() !== req.user._id.toString()) {
      res.status(403).json({ message: "Not authorized to pay for this booking" });
      return;
    }
    if (booking.status === "cancelled") {
      res.status(400).json({ message: "Cannot pay for a cancelled booking" });
      return;
    }
    if (booking.paymentStatus === "paid") {
      res.status(400).json({ message: "Booking is already paid" });
      return;
    }

    const restaurantName = (booking.restaurant as any)?.name || "QuickDine Restaurant";
    const amount = computeBookingAmountPaisa(booking.guests);
    booking.totalAmount = amount;
    booking.paymentMethod = "khalti";
    booking.paymentStatus = "pending";
    await booking.save();

    const purchaseOrderId = booking.bookingId;
    const purchaseOrderName = `QuickDine reservation - ${restaurantName}`;

    // Reuse existing initiated/pending payment for same booking to avoid duplicates.
    let payment = await Payment.findOne({
      booking: booking._id,
      user: req.user._id,
      provider: "khalti",
      status: { $in: ["initiated", "pending"] },
      amount,
    }).sort({ createdAt: -1 });

    if (!payment) {
      payment = await Payment.create({
        user: req.user._id,
        booking: booking._id,
        restaurant: (booking.restaurant as any)?._id || booking.restaurant,
        provider: "khalti",
        amount,
        currency: "NPR",
        status: "initiated",
        purchaseOrderId,
        purchaseOrderName,
      });
    }

    const websiteUrl = process.env.KHALTI_WEBSITE_URL || process.env.CLIENT_URL || "http://localhost:5173";
    const returnUrl = process.env.KHALTI_RETURN_URL || `${websiteUrl.replace(/\/$/, "")}/payment/verify`;

    const payload = {
      return_url: returnUrl,
      website_url: websiteUrl,
      amount,
      purchase_order_id: purchaseOrderId,
      purchase_order_name: purchaseOrderName,
      customer_info: {
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone || "9800000000",
      },
    };

    const data = await khaltiRequest("/epayment/initiate/", payload);
    if (!data?.pidx || !data?.payment_url) {
      res.status(502).json({ message: "Khalti did not return a valid payment session" });
      return;
    }

    payment.pidx = data.pidx;
    payment.paymentUrl = data.payment_url;
    payment.status = "pending";
    payment.rawInitiateResponse = data;
    await payment.save();

    res.json({
      message: "Khalti payment initiated",
      paymentUrl: data.payment_url,
      pidx: data.pidx,
      bookingId: booking._id,
      amount,
    });
  } catch (error: any) {
    console.error("initiateKhaltiPayment error:", error);
    res.status(error?.status || 500).json({ message: error?.message || "Server error" });
  }
};

// POST /api/payments/khalti/verify
export const verifyKhaltiPayment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }
    const { pidx } = req.body || {};
    if (!pidx || typeof pidx !== "string") {
      res.status(400).json({ message: "pidx is required" });
      return;
    }

    const payment = await Payment.findOne({ pidx, provider: "khalti" });
    if (!payment) {
      res.status(404).json({ message: "Payment record not found" });
      return;
    }
    if (payment.user.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      res.status(403).json({ message: "Not authorized to verify this payment" });
      return;
    }

    const booking = await Booking.findById(payment.booking);
    if (!booking) {
      res.status(404).json({ message: "Associated booking not found" });
      return;
    }

    // Idempotent: if already verified/paid, return current state.
    if (payment.status === "paid" && booking.paymentStatus === "paid") {
      res.json({
        message: "Payment already verified",
        verified: true,
        paymentStatus: payment.status,
        booking,
      });
      return;
    }

    const lookup = await khaltiRequest("/epayment/lookup/", { pidx });
    payment.rawVerifyResponse = lookup;

    const status = String(lookup?.status || "");
    const totalAmount = Number(lookup?.total_amount);
    const transactionId = lookup?.transaction_id ? String(lookup.transaction_id) : undefined;

    if (status !== "Completed") {
      payment.status = status === "Pending" ? "pending" : "failed";
      await payment.save();
      if (booking.paymentStatus !== "paid") {
        booking.paymentStatus = payment.status === "pending" ? "pending" : "failed";
        await booking.save();
      }
      res.status(400).json({
        message: `Payment not completed (status: ${status || "unknown"})`,
        verified: false,
        status,
        bookingId: booking._id,
      });
      return;
    }

    // Validate amount and purchase order
    if (!Number.isFinite(totalAmount) || totalAmount !== payment.amount) {
      payment.status = "failed";
      await payment.save();
      booking.paymentStatus = "failed";
      await booking.save();
      res.status(400).json({ message: "Payment amount mismatch", verified: false });
      return;
    }
    if (lookup?.pidx && String(lookup.pidx) !== payment.pidx) {
      payment.status = "failed";
      await payment.save();
      res.status(400).json({ message: "Payment pidx mismatch", verified: false });
      return;
    }

    payment.status = "paid";
    payment.transactionId = transactionId;
    payment.verifiedAt = new Date();
    await payment.save();

    booking.paymentStatus = "paid";
    booking.paymentMethod = "khalti";
    booking.totalAmount = payment.amount;
    // Keep reservation confirmed; do not cancel/overwrite completed states.
    if (booking.status !== "cancelled" && booking.status !== "completed") {
      booking.status = "confirmed";
    }
    await booking.save();

    res.json({
      message: "Payment verified successfully",
      verified: true,
      paymentStatus: "paid",
      transactionId,
      booking,
    });
  } catch (error: any) {
    console.error("verifyKhaltiPayment error:", error);
    res.status(error?.status || 500).json({ message: error?.message || "Server error" });
  }
};
