/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { useAppContext } from "../context/AppContext.tsx";
import Navbar from "../components/Navbar.tsx";
import Footer from "../components/Footer.tsx";
import { ChevronRight } from "lucide-react";
import toast from "react-hot-toast";
import Loader from "../components/Loader.tsx";
import BookingSuccess from "../components/booking/BookingSuccess.tsx";
import BookingSummary from "../components/booking/BookingSummary.tsx";
import BookingForm from "../components/booking/BookingForm.tsx";
import { api, getApiErrorMessage } from "../lib/api";

export default function BookingConfirmation() {
    const { slug } = useParams<{ slug: string }>();
    const [searchParams] = useSearchParams();
    const { user } = useAppContext();

    const [restaurant, setRestaurant] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [confirming, setConfirming] = useState(false);
    const [confirmedBooking, setConfirmedBooking] = useState<any>(null);
    const [paying, setPaying] = useState(false);
    const [paymentMessage, setPaymentMessage] = useState("");

    const [name, setName] = useState(user?.name || "");
    const [email, setEmail] = useState(user?.email || "");
    const [phone, setPhone] = useState(user?.phone || "");
    const [occasion, setOccasion] = useState("");
    const [specialRequests, setSpecialRequests] = useState("");

    const slot = searchParams.get("slot") || "";
    const date = searchParams.get("date") || "";
    const guests = searchParams.get("guests") || "2";

    useEffect(() => {
        if (user) {
            setName(user.name || "");
            setEmail(user.email || "");
            if (user.phone) setPhone(user.phone);
        }
    }, [user]);

    useEffect(() => {
        const fetchRestaurant = async () => {
            if (!slug) return;
            setLoading(true);
            try {
                const { data } = await api.get(`/restaurants/${slug}`);
                setRestaurant(data);
            } catch (err) {
                toast.error(getApiErrorMessage(err, "Restaurant not found"));
                setRestaurant(null);
            } finally {
                setLoading(false);
            }
        };
        fetchRestaurant();
    }, [slug]);

    if (loading) return <Loader text="Retrieving Dining Details..." />;

    if (!restaurant) {
        return (
            <div className="min-h-screen bg-surface flex flex-col pt-20">
                <Navbar />
                <main className="grow flex items-center justify-center px-6">
                    <div className="text-center space-y-3">
                        <h2 className="font-display text-2xl text-primary">Restaurant not found</h2>
                        <Link to="/search" className="text-secondary text-sm underline">Back to search</Link>
                    </div>
                </main>
                <Footer />
            </div>
        );
    }

    if (!slot || !date) {
        return (
            <div className="min-h-screen bg-surface flex flex-col pt-20">
                <Navbar />
                <main className="grow flex items-center justify-center px-6">
                    <div className="text-center space-y-3">
                        <h2 className="font-display text-2xl text-primary">Missing reservation details</h2>
                        <p className="text-sm text-black/55">Please select a date and time slot from the restaurant page.</p>
                        <Link to={`/restaurant/${restaurant.slug}`} className="text-secondary text-sm underline">Back to restaurant</Link>
                    </div>
                </main>
                <Footer />
            </div>
        );
    }

    const handleConfirmSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!slot || !date) {
            toast.error("Reservation details are missing. Return to restaurant details.");
            return;
        }
        try {
            setConfirming(true);
            const { data } = await api.post("/bookings", {
                restaurantId: restaurant._id,
                date,
                time: slot,
                guests: Number(guests),
                occasion,
                specialRequests,
            });
            setConfirmedBooking(data);
            setPaymentMessage("Reservation created. You can optionally pay the demo reservation fee via Khalti sandbox.");
            toast.success("Reservation confirmed!");
        } catch (error: any) {
            toast.error(getApiErrorMessage(error, "Could not create booking"));
        } finally {
            setConfirming(false);
        }
    };

    const handlePayWithKhalti = async () => {
        if (!confirmedBooking?._id) return;
        try {
            setPaying(true);
            const { data } = await api.post("/payments/khalti/initiate", { bookingId: confirmedBooking._id });
            if (data?.paymentUrl) {
                window.location.href = data.paymentUrl;
                return;
            }
            toast.error("Khalti did not return a payment URL.");
        } catch (error) {
            const msg = getApiErrorMessage(error, "Could not initiate Khalti payment");
            setPaymentMessage(msg);
            toast.error(msg);
        } finally {
            setPaying(false);
        }
    };

    if (confirmedBooking) {
        return (
            <div className="min-h-screen bg-surface flex flex-col pt-20">
                <Navbar />
                <main className="grow flex items-center justify-center py-12 px-6">
                    <BookingSuccess
                        confirmedBooking={confirmedBooking}
                        restaurant={restaurant}
                        date={date}
                        slot={slot}
                        guests={guests}
                        onPayWithKhalti={handlePayWithKhalti}
                        paying={paying}
                        paymentMessage={paymentMessage}
                    />
                </main>
                <Footer />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-surface flex flex-col pt-20">
            <Navbar />
            <main className="grow max-w-7xl w-full mx-auto px-6 md:px-10 py-12">
                <div className="flex items-center gap-2 mb-10 pb-4 border-b border-outline-variant/10 text-xs text-black/55">
                    <Link to={`/restaurant/${restaurant.slug}`} className="hover:text-primary transition-colors">
                        {restaurant.name}
                    </Link>
                    <ChevronRight size={14} />
                    <span className="text-primary">Details & Confirmation</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                    <div className="lg:col-span-5">
                        <BookingSummary restaurant={restaurant} date={date} slot={slot} guests={guests} />
                    </div>
                    <div className="lg:col-span-7">
                        <BookingForm
                            name={name}
                            setName={setName}
                            email={email}
                            setEmail={setEmail}
                            phone={phone}
                            setPhone={setPhone}
                            occasion={occasion}
                            setOccasion={setOccasion}
                            specialRequests={specialRequests}
                            setSpecialRequests={setSpecialRequests}
                            confirming={confirming}
                            onSubmit={handleConfirmSubmit}
                        />
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}


