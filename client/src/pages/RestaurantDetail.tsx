/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext.tsx";
import Navbar from "../components/Navbar.tsx";
import Footer from "../components/Footer.tsx";
import AuthModal from "../components/AuthModal.tsx";
import toast from "react-hot-toast";
import Loader from "../components/Loader.tsx";
import RestaurantHero from "../components/restaurant/RestaurantHero.tsx";
import RestaurantInfo from "../components/restaurant/RestaurantInfo.tsx";
import RestaurantReviews from "../components/restaurant/RestaurantReviews.tsx";
import BookingWidget from "../components/restaurant/BookingWidget.tsx";
import { api, getApiErrorMessage } from "../lib/api";

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function RestaurantDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { isAuthenticated, setAuthModalOpen } = useAppContext();
  const navigate = useNavigate();

  const [restaurant, setRestaurant] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [selectedGuests, setSelectedGuests] = useState("2");
  const [selectedSlot, setSelectedSlot] = useState("");
  const [slotsAvailability, setSlotsAvailability] = useState<any[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    const fetchRestaurant = async () => {
      if (!slug) return;
      setLoading(true);
      try {
        const { data } = await api.get(`/restaurants/${slug}`);
        setRestaurant(data);
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Restaurant not found"));
        setRestaurant(null);
      } finally {
        setLoading(false);
      }
    };
    fetchRestaurant();
  }, [slug]);

  useEffect(() => {
    const fetchAvailability = async () => {
      if (!restaurant?._id || !selectedDate) return;
      setLoadingSlots(true);
      try {
        const { data } = await api.get(`/restaurants/${restaurant._id}/availability`, {
          params: { date: selectedDate },
        });
        setSlotsAvailability(Array.isArray(data?.slots) ? data.slots : []);
      } catch (error) {
        console.error(getApiErrorMessage(error));
        // fallback to restaurant slots (no capacity info)
        setSlotsAvailability((restaurant.availableSlots || []).map((t: string) => ({ time: t, availableSeats: restaurant.totalSeats || 20, isAvailable: true })));
      } finally {
        setLoadingSlots(false);
      }
    };
    fetchAvailability();
  }, [restaurant?._id, selectedDate, restaurant?.availableSlots, restaurant?.totalSeats]);

  // Reset slot when date/guest changes
  useEffect(() => {
    setSelectedSlot("");
  }, [selectedDate, selectedGuests]);

  if (loading) return <Loader text="Loading Restaurant Details..." />;
  if (!restaurant) {
    return (
      <div className="min-h-screen bg-surface flex flex-col pt-20">
        <Navbar />
        <main className="grow flex items-center justify-center px-6">
          <div className="text-center space-y-3">
            <h2 className="font-display text-2xl text-primary">Restaurant not found</h2>
            <p className="text-sm text-black/55">The restaurant youâ€™re looking for may be unavailable.</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const handleReserveClick = () => {
    if (!selectedDate) { toast.error("Please select a date."); return; }
    if (!selectedSlot) { toast.error("Please select a dining time slot."); return; }
    if (!isAuthenticated) { setAuthModalOpen(true); return; }
    navigate(`/booking/${restaurant.slug}?slot=${encodeURIComponent(selectedSlot)}&date=${encodeURIComponent(selectedDate)}&guests=${encodeURIComponent(selectedGuests)}`);
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col pt-20">
      <Navbar />
      <AuthModal />
      <RestaurantHero restaurant={restaurant} />
      <main className="grow max-w-7xl w-full mx-auto px-6 md:px-10 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-8 space-y-12">
            <RestaurantInfo restaurant={restaurant} />
            <RestaurantReviews restaurantId={restaurant._id} reviews={restaurant.reviews || []} onReviewAdded={(r: any, stats: any) => {
              setRestaurant((prev: any) => prev ? ({ ...prev, reviews: [r, ...(prev.reviews || []).filter((x: any) => x._id !== r._id)], rating: stats?.rating ?? prev.rating, reviewCount: stats?.reviewCount ?? prev.reviewCount }) : prev);
            }} />
          </div>
          <div className="lg:col-span-4 lg:sticky lg:top-36">
            <BookingWidget
              restaurant={restaurant}
              selectedDate={selectedDate}
              setSelectedDate={setSelectedDate}
              selectedGuests={selectedGuests}
              setSelectedGuests={setSelectedGuests}
              selectedSlot={selectedSlot}
              setSelectedSlot={setSelectedSlot}
              slotsAvailability={slotsAvailability}
              loadingSlots={loadingSlots}
              isAuthenticated={isAuthenticated}
              handleReserveClick={handleReserveClick}
            />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

