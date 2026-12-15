/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { Star } from "lucide-react";
import toast from "react-hot-toast";
import { api, getApiErrorMessage } from "../../lib/api";
import { useAppContext } from "../../context/AppContext";

interface Props {
    restaurantId: string;
    reviews: any[];
    onReviewAdded?: (review: any, stats?: { rating: number; reviewCount: number }) => void;
}

export default function RestaurantReviews({ restaurantId, reviews, onReviewAdded }: Props) {
    const { isAuthenticated, setAuthModalOpen, user } = useAppContext();
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isAuthenticated) { setAuthModalOpen(true); return; }
        if (!comment.trim()) { toast.error("Please write a short comment."); return; }
        try {
            setSubmitting(true);
            const { data } = await api.post(`/restaurants/${restaurantId}/reviews`, { rating, comment: comment.trim() });
            const review = data?.review || data;
            toast.success(data?.updated ? "Review updated" : "Review submitted");
            setComment("");
            onReviewAdded?.(review, { rating: data?.rating, reviewCount: data?.reviewCount });
        } catch (err) {
            toast.error(getApiErrorMessage(err, "Could not submit review"));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <section className="space-y-8 pt-6 border-t border-outline-variant/10 text-left">
            <h3 className="font-display text-xl font-semibold text-primary">Guest Experiences</h3>

            <form onSubmit={handleSubmit} className="bg-white border border-outline-variant/15 p-4 rounded-md space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                    <p className="text-xs text-black/60">{isAuthenticated ? `Reviewing as ${user?.name}` : "Sign in to leave a review (booking required)."}</p>
                    <div className="flex items-center gap-1">
                        {[1,2,3,4,5].map((n) => (
                            <button type="button" key={n} onClick={() => setRating(n)} className="cursor-pointer">
                                <Star size={16} className={n <= rating ? "text-secondary" : "text-outline-variant"} fill={n <= rating ? "currentColor" : "none"} />
                            </button>
                        ))}
                    </div>
                </div>
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="Share your experience..." className="w-full bg-surface-container-low/20 border border-outline-variant/30 rounded-sm p-3 text-xs focus:border-secondary focus:outline-none" />
                <button type="submit" disabled={submitting} className="bg-primary hover:bg-secondary text-white px-4 py-2.5 text-[10px] tracking-widest uppercase font-medium cursor-pointer disabled:opacity-60">
                    {submitting ? "Submitting..." : "Submit Review"}
                </button>
            </form>

            <div className="space-y-6">
                {(!reviews || reviews.length === 0) ? (
                    <p className="text-xs text-black/55 italic">No reviews yet. Be the first to share your experience!</p>
                ) : (
                    reviews.map((r: any) => (
                        <div key={r._id} className="pb-6 border-b border-outline-variant/10 last:border-b-0 space-y-2">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h4 className="text-sm font-medium text-primary">{r.user?.name || r.userName || "Guest"}</h4>
                                    <span className="text-xs text-black/55">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ""}</span>
                                </div>
                                <div className="flex items-center gap-0.5 text-secondary">
                                    {[...Array(5)].map((_, i) => (
                                        <Star key={i} size={12} fill={i < r.rating ? "currentColor" : "none"} className={i < r.rating ? "" : "text-outline-variant"} />
                                    ))}
                                </div>
                            </div>
                            <p className="text-xs text-black/55 max-w-lg leading-relaxed">{r.comment}</p>
                        </div>
                    ))
                )}
            </div>
        </section>
    );
}
