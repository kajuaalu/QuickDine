/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar.tsx";
import Footer from "../components/Footer.tsx";
import RestaurantCard from "../components/RestaurantCard.tsx";
import AuthModal from "../components/AuthModal.tsx";
import { SlidersHorizontal, Search as SearchIcon, X, Check, MapPin, SearchXIcon, Navigation } from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";

export default function Search() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [restaurants, setRestaurants] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [locating, setLocating] = useState(false);

    const [showMobileFilters, setShowMobileFilters] = useState(false);

    const searchVal = searchParams.get("search") || "";
    const locationVal = searchParams.get("location") || "";
    const dishVal = searchParams.get("dish") || "";
    const cuisinesSelected = searchParams.getAll("cuisine");
    const pricesSelected = searchParams.getAll("priceRange");
    const dietarySelected = searchParams.getAll("dietary");
    const occasionSelected = searchParams.getAll("occasion");
    const sortVal = searchParams.get("sort") || "newest";
    const minRatingVal = searchParams.get("rating") || "";
    const hasOffersVal = searchParams.get("hasOffers") === "true";
    const lat = searchParams.get("lat");
    const lng = searchParams.get("lng");

    const [tempSearch, setTempSearch] = useState(searchVal);
    const [tempLocation, setTempLocation] = useState(locationVal);
    const [tempDish, setTempDish] = useState(dishVal);

    useEffect(() => {
        setTempSearch(searchVal);
        setTempLocation(locationVal);
        setTempDish(dishVal);
    }, [searchVal, locationVal, dishVal]);

    useEffect(() => {
        const fetchRestaurants = async () => {
            setLoading(true);
            setError("");
            try {
                const params = new URLSearchParams(searchParams);
                // default sort
                if (!params.get("sort")) params.set("sort", "newest");
                const { data } = await api.get(`/restaurants?${params.toString()}`);
                setRestaurants(Array.isArray(data) ? data : []);
            } catch (err) {
                setError(getApiErrorMessage(err, "Failed to load restaurants"));
                setRestaurants([]);
            } finally {
                setLoading(false);
            }
        };
        fetchRestaurants();
    }, [searchParams]);

    const updateParams = (mutate: (p: URLSearchParams) => void) => {
        const next = new URLSearchParams(searchParams);
        mutate(next);
        setSearchParams(next);
    };

    const handleTextSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        updateParams((p) => {
            if (tempSearch.trim()) p.set("search", tempSearch.trim()); else p.delete("search");
            if (tempLocation.trim()) p.set("location", tempLocation.trim()); else p.delete("location");
            if (tempDish.trim()) p.set("dish", tempDish.trim()); else p.delete("dish");
        });
    };

    const toggleMulti = (key: string, value: string) => {
        updateParams((p) => {
            const current = p.getAll(key);
            if (current.includes(value)) {
                const updated = current.filter((v) => v !== value);
                p.delete(key);
                updated.forEach((v) => p.append(key, v));
            } else {
                p.append(key, value);
            }
        });
    };

    const handleSortChange = (sort: string) => updateParams((p) => { if (sort) p.set("sort", sort); else p.delete("sort"); });
    const handleRatingChange = (rating: string) => updateParams((p) => { if (rating) p.set("rating", rating); else p.delete("rating"); });
    const handleOffersToggle = () => updateParams((p) => { if (p.get("hasOffers") === "true") p.delete("hasOffers"); else p.set("hasOffers", "true"); });

    const clearAllFilters = () => {
        setSearchParams(new URLSearchParams());
        setTempSearch(""); setTempLocation(""); setTempDish("");
    };

    const handleNearMe = () => {
        if (!navigator.geolocation) {
            setError("Geolocation is not supported by your browser.");
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                updateParams((p) => {
                    p.set("lat", pos.coords.latitude.toFixed(6));
                    p.set("lng", pos.coords.longitude.toFixed(6));
                    p.set("radiusKm", "25");
                    p.set("sort", "distance");
                });
                setLocating(false);
            },
            () => {
                setError("Location access was denied or unavailable. You can still search by area name.");
                setLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const clearNearMe = () => updateParams((p) => { p.delete("lat"); p.delete("lng"); p.delete("radiusKm"); if (p.get("sort") === "distance") p.set("sort", "newest"); });

    const priceOptions = ["$", "$$", "$$$", "$$$$"];
    const cuisineOptions = ["Nepali", "Indian", "Chinese", "Korean", "Italian", "Japanese", "French", "Vegetarian"];
    const dietaryOptions = ["vegetarian", "vegan", "halal", "gluten-free"];
    const occasionOptions = ["birthday", "date night", "family gathering", "business meeting", "celebration", "casual dining"];

    const activeFilterCount = cuisinesSelected.length + pricesSelected.length + dietarySelected.length + occasionSelected.length + (minRatingVal ? 1 : 0) + (hasOffersVal ? 1 : 0) + (dishVal ? 1 : 0) + (lat && lng ? 1 : 0);

    return (
        <div className="min-h-screen bg-surface flex flex-col pt-20">
            <Navbar />
            <AuthModal />

            <div className="bg-white border-b border-outline-variant/10 py-4 z-10 sticky top-16 shadow-sm">
                <div className="max-w-7xl mx-auto px-6 md:px-10 flex flex-col md:flex-row gap-4 items-center justify-between">
                    <form onSubmit={handleTextSubmit} className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                        <div className="relative grow sm:grow-0 min-w-[180px]">
                            <SearchIcon size={16} className="absolute left-2.5 top-2 text-black/55" />
                            <input type="text" placeholder="Restaurant, cuisine..." value={tempSearch} onChange={(e) => setTempSearch(e.target.value)} className="w-full pl-9 pr-3 py-2 text-xs border border-outline-variant/40 rounded-md focus:border-secondary focus:outline-none bg-surface-container-low/30" />
                        </div>
                        <div className="relative grow sm:grow-0 min-w-[160px]">
                            <MapPin size={16} className="absolute left-2.5 top-2 text-black/55" />
                            <input type="text" placeholder="Location..." value={tempLocation} onChange={(e) => setTempLocation(e.target.value)} className="w-full pl-9 pr-3 py-2 text-xs border border-outline-variant/40 rounded-md focus:border-secondary focus:outline-none bg-surface-container-low/30" />
                        </div>
                        <div className="relative grow sm:grow-0 min-w-[140px]">
                            <input type="text" placeholder="Dish (momo, biryani...)" value={tempDish} onChange={(e) => setTempDish(e.target.value)} className="w-full px-3 py-2 text-xs border border-outline-variant/40 rounded-md focus:border-secondary focus:outline-none bg-surface-container-low/30" />
                        </div>
                        <button type="submit" className="bg-primary hover:bg-secondary text-white text-[10px] font-medium tracking-wider uppercase px-5 py-2.5 rounded-md cursor-pointer transition-colors">SEARCH</button>
                        <button type="button" onClick={lat && lng ? clearNearMe : handleNearMe} className={`text-[10px] font-medium tracking-wider uppercase px-4 py-2.5 rounded-md cursor-pointer transition-colors border ${lat && lng ? "bg-secondary/10 border-secondary text-secondary" : "border-outline-variant/40 text-black/60 hover:border-primary"}`}>
                            <span className="inline-flex items-center gap-1.5"><Navigation size={13} />{locating ? "LOCATING..." : lat && lng ? "NEAR ME ON" : "NEAR ME"}</span>
                        </button>
                    </form>
                    <div className="flex gap-3 w-full md:w-auto justify-end">
                        <button onClick={() => setShowMobileFilters(true)} className="md:hidden flex items-center gap-1.5 border border-outline-variant/50 hover:border-primary text-xs font-medium px-4 py-2 bg-white cursor-pointer transition-colors">
                            <SlidersHorizontal size={14} />
                            <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}</span>
                        </button>
                    </div>
                </div>
            </div>

            <main className="grow max-w-7xl w-full mx-auto px-6 md:px-10 py-10 flex gap-10">
                <aside className="hidden md:block w-64 shrink-0">
                    <div className="sticky top-44 space-y-7">
                        <div className="flex justify-between items-center pb-4 border-b border-outline-variant/10">
                            <h3 className="font-display text-lg font-medium text-primary">Filters</h3>
                            <button onClick={clearAllFilters} className="text-[10px] font-medium text-secondary hover:text-primary tracking-wider uppercase cursor-pointer">Clear All</button>
                        </div>

                        <FilterBlock title="Cuisine">
                            {cuisineOptions.map((c) => <CheckRow key={c} label={c} active={cuisinesSelected.includes(c)} onClick={() => toggleMulti("cuisine", c)} />)}
                        </FilterBlock>

                        <FilterBlock title="Dietary">
                            {dietaryOptions.map((d) => <CheckRow key={d} label={d} active={dietarySelected.includes(d)} onClick={() => toggleMulti("dietary", d)} />)}
                        </FilterBlock>

                        <FilterBlock title="Occasion">
                            {occasionOptions.map((o) => <CheckRow key={o} label={o} active={occasionSelected.includes(o)} onClick={() => toggleMulti("occasion", o)} />)}
                        </FilterBlock>

                        <div className="space-y-3">
                            <h4 className="text-xs text-primary tracking-wider uppercase">Price / Budget</h4>
                            <div className="grid grid-cols-4 gap-1.5">
                                {priceOptions.map((p) => {
                                    const active = pricesSelected.includes(p);
                                    return <button key={p} onClick={() => toggleMulti("priceRange", p)} className={`py-2 text-center text-xs transition-colors cursor-pointer border rounded-sm ${active ? "bg-primary border-primary text-white" : "border-outline-variant/50 text-on-surface hover:border-primary"}`}>{p}</button>;
                                })}
                            </div>
                        </div>

                        <FilterBlock title="Min Rating">
                            <div className="flex flex-wrap gap-2">
                                {["", "3", "4", "4.5"].map((r) => (
                                    <button key={r || "any"} onClick={() => handleRatingChange(r)} className={`px-3 py-1.5 text-[10px] border rounded-sm cursor-pointer ${minRatingVal === r ? "bg-primary border-primary text-white" : "border-outline-variant/40 text-black/60 hover:border-primary"}`}>
                                        {r ? `${r}+` : "Any"}
                                    </button>
                                ))}
                            </div>
                        </FilterBlock>

                        <label className="flex items-center justify-between text-xs text-black/60 cursor-pointer">
                            <span className="tracking-wider uppercase">Has Offers</span>
                            <button type="button" onClick={handleOffersToggle} className={`w-10 h-5 rounded-full transition-colors relative ${hasOffersVal ? "bg-secondary" : "bg-outline-variant/40"}`}>
                                <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${hasOffersVal ? "left-5" : "left-0.5"}`} />
                            </button>
                        </label>
                    </div>
                </aside>

                <div className="flex-1 flex flex-col">
                    <div className="flex justify-between items-center mb-8 pb-4 border-b border-outline-variant/10 gap-4 flex-wrap">
                        <p className="text-sm text-black/55">{restaurants.length} {restaurants.length === 1 ? "Restaurant" : "Restaurants"} Found</p>
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-black/55 tracking-wider uppercase">SORT BY:</span>
                            <select value={sortVal} onChange={(e) => handleSortChange(e.target.value)} className="text-xs bg-transparent border border-outline-variant/30 px-3 py-1.5 focus:outline-none cursor-pointer rounded-sm">
                                <option value="newest">Newest</option>
                                <option value="popular">Most Popular</option>
                                <option value="rating">Top Rated</option>
                                <option value="value">Best Value</option>
                                <option value="price_low">Price: Low to High</option>
                                <option value="price_high">Price: High to Low</option>
                                {lat && lng && <option value="distance">Nearest</option>}
                            </select>
                        </div>
                    </div>

                    {error && <div className="mb-4 p-3 border border-error/20 bg-error-container/20 text-error text-xs rounded-sm">{error}</div>}

                    {loading ? (
                        <div className="grow flex justify-center items-center py-24"><div className="w-10 h-10 border-2 border-outline-variant/30 border-t-secondary rounded-full animate-spin"></div></div>
                    ) : restaurants.length === 0 ? (
                        <div className="grow flex flex-col items-center justify-center py-24 text-center">
                            <SearchXIcon size={36} className="text-outline-variant mb-4" />
                            <h3 className="font-display text-xl font-medium mb-2">No Restaurants Found</h3>
                            <p className="text-xs text-black/50 max-w-sm mb-6">Try widening your filters, changing location, or turning off Near Me.</p>
                            <button onClick={clearAllFilters} className="bg-primary hover:bg-secondary text-white text-xs tracking-widest uppercase px-6 py-3 transition-colors cursor-pointer">CLEAR ALL FILTERS</button>
                        </div>
                    ) : (
                        <div className="grid gap-6 grow grid-cols-1 lg:grid-cols-2">
                            {restaurants.map((restaurant) => <RestaurantCard key={restaurant._id} restaurant={restaurant} />)}
                        </div>
                    )}
                </div>
            </main>

            {showMobileFilters && (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm md:hidden animate-in fade-in duration-200">
                    <div className="w-80 bg-white h-full p-6 flex flex-col justify-between shadow-2xl overflow-y-auto">
                        <div>
                            <div className="flex justify-between items-center pb-4 border-b border-outline-variant/10">
                                <h3 className="font-display text-lg font-medium text-primary">Filters</h3>
                                <button onClick={() => setShowMobileFilters(false)} className="p-1 text-black/55 hover:text-primary cursor-pointer"><X size={20} /></button>
                            </div>
                            <div className="py-5 space-y-5">
                                <FilterBlock title="Cuisine">{cuisineOptions.map((c) => <CheckRow key={c} label={c} active={cuisinesSelected.includes(c)} onClick={() => toggleMulti("cuisine", c)} />)}</FilterBlock>
                                <FilterBlock title="Dietary">{dietaryOptions.map((d) => <CheckRow key={d} label={d} active={dietarySelected.includes(d)} onClick={() => toggleMulti("dietary", d)} />)}</FilterBlock>
                                <FilterBlock title="Occasion">{occasionOptions.map((o) => <CheckRow key={o} label={o} active={occasionSelected.includes(o)} onClick={() => toggleMulti("occasion", o)} />)}</FilterBlock>
                                <div className="space-y-2">
                                    <h4 className="text-xs font-medium text-primary tracking-wider uppercase">Price Range</h4>
                                    <div className="grid grid-cols-4 gap-1.5">{priceOptions.map((p) => <button key={p} onClick={() => toggleMulti("priceRange", p)} className={`py-2 text-center text-xs border rounded-sm ${pricesSelected.includes(p) ? "bg-primary border-primary text-white" : "border-outline-variant/50"}`}>{p}</button>)}</div>
                                </div>
                                <label className="flex items-center justify-between text-xs text-black/60 cursor-pointer"><span className="tracking-wider uppercase">Has Offers</span><input type="checkbox" checked={hasOffersVal} onChange={handleOffersToggle} /></label>
                            </div>
                        </div>
                        <div className="border-t border-outline-variant/10 pt-4 flex gap-3">
                            <button onClick={clearAllFilters} className="flex-1 border border-outline-variant/50 py-3 text-xs font-medium tracking-widest uppercase cursor-pointer">CLEAR</button>
                            <button onClick={() => setShowMobileFilters(false)} className="flex-1 bg-primary text-white py-3 text-xs font-medium tracking-widest uppercase cursor-pointer">APPLY</button>
                        </div>
                    </div>
                </div>
            )}
            <Footer />
        </div>
    );
}

function FilterBlock({ title, children }: { title: string; children: any }) {
    return (
        <div className="space-y-3">
            <h4 className="text-xs font-medium text-primary tracking-wider uppercase">{title}</h4>
            <div className="space-y-2">{children}</div>
        </div>
    );
}

function CheckRow({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
    return (
        <button onClick={onClick} className="w-full flex items-center justify-between text-left text-xs text-black/55 hover:text-primary transition-colors cursor-pointer py-1 capitalize">
            <span>{label}</span>
            <div className={`w-4 h-4 border rounded-sm flex items-center justify-center transition-colors ${active ? "bg-primary border-primary text-white" : "border-outline-variant"}`}>
                {active && <Check size={10} />}
            </div>
        </button>
    );
}
