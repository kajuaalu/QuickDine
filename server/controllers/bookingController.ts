import { Response } from "express";
import { AuthRequest } from "../middlewares/auth.js";
import { Booking } from "../models/Booking.js";
import Restaurant from "../models/Restaurant.js";

function parseBookingDate(dateStr: string): Date | null {
  // Expect YYYY-MM-DD; store as UTC midnight to avoid local timezone drift.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function isPastDate(dateStr: string): boolean {
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return dateStr < todayStr;
}

// POST /api/bookings
export const createBooking = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { restaurantId, date, time, guests, occasion, specialRequests } = req.body;

    if (!restaurantId || !date || !time || !guests) {
      res.status(400).json({ message: "restaurantId, date, time, and guests are required" });
      return;
    }

    const dateStr = String(date);
    const bookingDate = parseBookingDate(dateStr);
    if (!bookingDate) {
      res.status(400).json({ message: "Invalid date format. Use YYYY-MM-DD" });
      return;
    }
    if (isPastDate(dateStr)) {
      res.status(400).json({ message: "Cannot book a past date" });
      return;
    }

    const requestedGuests = Number(guests);
    if (!Number.isFinite(requestedGuests) || requestedGuests < 1) {
      res.status(400).json({ message: "Guests must be at least 1" });
      return;
    }

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      res.status(404).json({ message: "Restaurant not found" });
      return;
    }
    if (restaurant.status !== "approved") {
      res.status(403).json({ message: "Reservations are not open for this restaurant yet" });
      return;
    }
    if (!restaurant.availableSlots.includes(String(time))) {
      res.status(400).json({ message: "Selected time slot is not available" });
      return;
    }

    const existingBookings = await Booking.find({
      restaurant: restaurantId,
      date: bookingDate,
      time: String(time),
      status: "confirmed",
    });

    const bookedSeats = existingBookings.reduce((sum, b) => sum + b.guests, 0);
    const totalSeats = restaurant.totalSeats || 20;
    const availableSeats = Math.max(0, totalSeats - bookedSeats);

    if (requestedGuests > availableSeats) {
      res.status(409).json({ message: `Only ${availableSeats} seats are available for the selected date and time` });
      return;
    }

    const booking = await Booking.create({
      user: req.user?._id,
      restaurant: restaurantId,
      date: bookingDate,
      time: String(time),
      guests: requestedGuests,
      occasion: occasion ? String(occasion).trim() : "",
      specialRequests: specialRequests ? String(specialRequests).trim() : "",
      status: "confirmed",
      paymentStatus: "unpaid",
      paymentMethod: "none",
      totalAmount: requestedGuests * 100 * 100, // demo reservation fee (NPR 100/guest) in paisa
    });

    await Restaurant.findByIdAndUpdate(restaurantId, { $inc: { bookingCount: 1 } });

    const populatedBooking = await booking.populate("restaurant", "name image location address slug cuisine priceRange");
    res.status(201).json(populatedBooking);
  } catch (error: any) {
    console.error("createBooking error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/bookings/my
export const getMyBookings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const bookings = await Booking.find({ user: req.user?._id })
      .populate("restaurant", "name location image address slug cuisine priceRange")
      .sort({ date: -1, time: -1 });
    res.json(bookings);
  } catch (error: any) {
    console.error("getMyBookings error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/bookings/:id/cancel
export const cancelBooking = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      res.status(404).json({ message: "Booking not found" });
      return;
    }

    if (booking.user.toString() !== req.user?._id.toString()) {
      res.status(403).json({ message: "You are not authorized to cancel this booking" });
      return;
    }

    if (booking.status === "cancelled") {
      res.status(400).json({ message: "Booking is already cancelled" });
      return;
    }

    booking.status = "cancelled";
    await booking.save();

    const populatedBooking = await booking.populate("restaurant", "name image location address slug cuisine priceRange");
    res.json(populatedBooking);
  } catch (error: any) {
    console.error("cancelBooking error:", error);
    res.status(500).json({ message: "Server error" });
  }
};