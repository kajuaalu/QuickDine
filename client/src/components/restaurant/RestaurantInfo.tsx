/* eslint-disable @typescript-eslint/no-explicit-any */
import { MapPin, Clock, Utensils, ChefHat, Tag, Leaf } from "lucide-react";

interface RestaurantInfoProps {
    restaurant: any;
}

export default function RestaurantInfo({ restaurant }: RestaurantInfoProps) {
    if (!restaurant) return null;
    const dishes = Array.isArray(restaurant.signatureDishes) ? restaurant.signatureDishes : [];
    const dietary = Array.isArray(restaurant.dietaryOptions) ? restaurant.dietaryOptions : [];
    const occasions = Array.isArray(restaurant.suitableFor) ? restaurant.suitableFor : [];
    const offers = Array.isArray(restaurant.offers) ? restaurant.offers.filter((o: any) => o?.isActive !== false) : [];

    return (
        <div className="space-y-10 text-left">
            <div className="grid grid-cols-3 gap-4 py-6 border-y border-outline-variant/10">
                <div className="text-center border-r border-outline-variant/10 px-2">
                    <ChefHat className="text-secondary mx-auto mb-2" size={20} />
                    <span className="block text-[9px] tracking-wider text-black/55 uppercase">CHEF</span>
                    <span className="text-xs text-primary mt-1 block">{restaurant.chef || "—"}</span>
                </div>
                <div className="text-center border-r border-outline-variant/10 px-2">
                    <Utensils className="text-secondary mx-auto mb-2" size={20} />
                    <span className="block text-[9px] tracking-wider text-black/55 uppercase">CUISINE</span>
                    <span className="text-xs text-primary mt-1 block">{restaurant.cuisine}</span>
                </div>
                <div className="text-center px-2">
                    <Clock className="text-secondary mx-auto mb-2" size={20} />
                    <span className="block text-[9px] tracking-wider text-black/55 uppercase">OPENING</span>
                    <span className="text-xs text-primary mt-1 block">{restaurant.openingHours || "Hours not specified"}</span>
                </div>
            </div>

            <section className="space-y-4">
                <h3 className="font-display text-xl font-semibold text-primary">About the Dining Room</h3>
                <p className="text-sm text-black/55 leading-relaxed">{restaurant.description}</p>
                <div className="flex items-start gap-2 text-sm text-black/55 pt-1">
                    <MapPin size={16} className="text-secondary shrink-0 mt-0.5" />
                    <span>{restaurant.address}{restaurant.location ? `, ${restaurant.location}` : ""}</span>
                </div>
            </section>

            {dishes.length > 0 && (
                <section className="space-y-3">
                    <h3 className="font-display text-lg font-medium text-primary">Signature Dishes</h3>
                    <div className="flex flex-wrap gap-2">
                        {dishes.map((d: string) => (
                            <span key={d} className="px-3 py-1.5 text-[11px] bg-surface-container-low border border-outline-variant/20 text-primary rounded-sm">{d}</span>
                        ))}
                    </div>
                </section>
            )}

            {(dietary.length > 0 || occasions.length > 0) && (
                <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {dietary.length > 0 && (
                        <div className="space-y-2">
                            <h4 className="text-xs font-medium tracking-wider uppercase text-primary flex items-center gap-2"><Leaf size={14} className="text-secondary" />Dietary Options</h4>
                            <div className="flex flex-wrap gap-2">{dietary.map((d: string) => <span key={d} className="px-2.5 py-1 text-[10px] border border-outline-variant/30 rounded-sm capitalize">{d}</span>)}</div>
                        </div>
                    )}
                    {occasions.length > 0 && (
                        <div className="space-y-2">
                            <h4 className="text-xs font-medium tracking-wider uppercase text-primary">Suitable For</h4>
                            <div className="flex flex-wrap gap-2">{occasions.map((o: string) => <span key={o} className="px-2.5 py-1 text-[10px] border border-outline-variant/30 rounded-sm capitalize">{o}</span>)}</div>
                        </div>
                    )}
                </section>
            )}

            {offers.length > 0 && (
                <section className="space-y-3">
                    <h3 className="font-display text-lg font-medium text-primary flex items-center gap-2"><Tag size={16} className="text-secondary" />Offers</h3>
                    <div className="space-y-2">
                        {offers.map((o: any, idx: number) => (
                            <div key={idx} className="p-4 border border-secondary/20 bg-secondary/5 rounded-sm">
                                <p className="text-sm font-medium text-primary">{o.title}{o.discountPercent ? ` (${o.discountPercent}% off)` : ""}</p>
                                {o.description && <p className="text-xs text-black/55 mt-1">{o.description}</p>}
                                {o.validUntil && <p className="text-[10px] text-black/45 mt-2">Valid until {new Date(o.validUntil).toLocaleDateString()}</p>}
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}


