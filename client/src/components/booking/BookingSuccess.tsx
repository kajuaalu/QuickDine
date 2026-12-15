/* eslint-disable @typescript-eslint/no-explicit-any */
import { Link } from "react-router-dom";
import { Calendar, Users, Clock, MapPin, Check } from "lucide-react";

interface BookingSuccessProps {
    confirmedBooking: any;
    restaurant: any;
    date: string;
    slot: string;
    guests: string;
    onPayWithKhalti?: () => void;
    paying?: boolean;
    paymentMessage?: string;
}

export default function BookingSuccess({ confirmedBooking, restaurant, date, slot, guests, onPayWithKhalti, paying, paymentMessage }: BookingSuccessProps) {
    if (!confirmedBooking || !restaurant) return null;

    return (
        <div className="max-w-xl w-full bg-white border border-outline-variant/20 p-10 text-center rounded-lg ambient-shadow space-y-8 animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 bg-secondary/15 rounded-full flex items-center justify-center text-secondary mx-auto">
                <Check size={32} />
            </div>

            <div className="space-y-3">
                <h2 className="font-display text-3xl font-medium text-primary">Reservation Confirmed</h2>
                <p className="text-xs text-black/55 max-w-sm mx-auto leading-relaxed">
                    A curated dining experience has been successfully reserved for you at{" "}
                    <span className="text-primary">{restaurant.name}</span>.
                </p>
            </div>

            {/* Confirmation Card Details */}
            <div className="bg-surface-container-low p-6 rounded-md space-y-4 text-left border border-outline-variant/10">
                <div className="flex justify-between items-center pb-3 border-b border-outline-variant/10">
                    <span className="text-[10px] font-medium text-black/55 tracking-wider uppercase">REFERENCE CODE</span>
                    <span className="text-sm font-medium text-secondary">{confirmedBooking.bookingId}</span>
                </div>

                <div className="space-y-3 text-xs text-on-surface">
                    <div className="flex items-center gap-3">
                        <Calendar size={14} className="text-black/55" />
                        <span>
                            {new Date(date).toLocaleDateString("en-US", {
                                weekday: "long",
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                            })}
                        </span>
                    </div>
                    <div className="flex items-center gap-3">
                        <Clock size={14} className="text-black/55" />
                        <span>{slot}</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <Users size={14} className="text-black/55" />
                        <span>{guests} Guests</span>
                    </div>
                    <div className="flex items-start gap-3">
                        <MapPin size={14} className="text-black/55 mt-0.5" />
                        <span>{restaurant.address}</span>
                    </div>
                </div>
            </div>

            {(paymentMessage || onPayWithKhalti) && (
                <div className="bg-white border border-outline-variant/10 p-4 rounded-md text-left space-y-3">
                    <p className="text-[10px] font-medium tracking-wider text-black/55 uppercase">Payment (Khalti Sandbox)</p>
                    {paymentMessage && <p className="text-xs text-black/60">{paymentMessage}</p>}
                    {onPayWithKhalti && confirmedBooking?.paymentStatus !== "paid" && (
                        <button
                            onClick={onPayWithKhalti}
                            disabled={paying}
                            className="w-full bg-[#5C2D91] hover:bg-[#4a2475] text-white py-3 text-xs font-medium tracking-widest uppercase transition-colors cursor-pointer disabled:opacity-60"
                        >
                            {paying ? "Redirecting to Khalti..." : "Pay with Khalti (Sandbox)"}
                        </button>
                    )}
                    {confirmedBooking?.paymentStatus === "paid" && (
                        <p className="text-xs text-green-700 font-medium">Payment verified.</p>
                    )}
                </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <Link
                    to="/dashboard"
                    className="flex-1 bg-primary hover:bg-primary-container text-white py-3.5 px-4 text-xs font-medium tracking-widest uppercase hover:text-secondary text-center cursor-pointer transition-colors"
                >
                    MY BOOKINGS
                </Link>
                <Link
                    to="/"
                    className="flex-1 border border-outline-variant/50 hover:border-primary text-primary py-3.5 px-4 text-xs font-medium tracking-widest uppercase text-center cursor-pointer transition-colors"
                >
                    DISCOVER MORE
                </Link>
            </div>
        </div>
    );
}
