/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { api, getApiErrorMessage } from "../lib/api";

export default function PaymentVerify() {
  const [params] = useSearchParams();
  const pidx = params.get("pidx") || "";
  const status = params.get("status") || "";
  const purchase_order_id = params.get("purchase_order_id") || "";
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const run = async () => {
      if (!pidx) { setError("Missing payment reference (pidx)."); setLoading(false); return; }
      try {
        const { data } = await api.post("/payments/khalti/verify", { pidx });
        setResult(data);
      } catch (e) {
        setError(getApiErrorMessage(e, "Payment verification failed"));
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [pidx]);

  const paid = result?.success && result?.payment?.status === "paid";
  const pending = result?.payment?.status === "pending" || status.toLowerCase() === "pending";

  return (
    <div className="min-h-screen bg-surface flex flex-col pt-20">
      <Navbar />
      <main className="grow max-w-2xl w-full mx-auto px-6 py-16">
        <div className="bg-white border border-outline-variant/20 rounded-md p-8 shadow-sm space-y-4 text-center">
          <p className="text-[10px] tracking-widest uppercase text-secondary font-medium">Khalti Payment Verification</p>
          <h1 className="font-display text-2xl text-primary">{loading ? "Verifying payment..." : paid ? "Payment Verified" : pending ? "Payment Pending" : "Payment Not Completed"}</h1>
          {loading && <div className="mx-auto w-8 h-8 border-2 border-outline-variant/30 border-t-secondary rounded-full animate-spin" />}
          {!loading && error && <p className="text-sm text-red-700 bg-red-50 border border-red-100 p-3 rounded">{error}</p>}
          {!loading && !error && (
            <div className="text-sm text-black/65 space-y-2">
              <p>Status: <span className={paid ? "text-green-700 font-medium" : "text-amber-700 font-medium"}>{result?.payment?.status || status || "unknown"}</span></p>
              {purchase_order_id && <p>Order: {purchase_order_id}</p>}
              {result?.payment?.transactionId && <p>Transaction: {result.payment.transactionId}</p>}
              {result?.booking && <p>Booking: {result.booking.bookingId} ({result.booking.paymentStatus})</p>}
              {!paid && <p className="text-xs text-black/50">If you were charged but see pending/failed, refresh this page or check your dashboard; status is only confirmed by server verification.</p>}
            </div>
          )}
          <div className="flex gap-3 justify-center pt-2">
            <Link to="/dashboard" className="bg-primary text-white px-5 py-2.5 text-[10px] tracking-widest uppercase">Go to Dashboard</Link>
            <Link to="/" className="border border-outline-variant/40 px-5 py-2.5 text-[10px] tracking-widest uppercase text-primary">Home</Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
