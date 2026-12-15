/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from "react";
import { Utensils, Upload, Image } from "lucide-react";
import toast from "react-hot-toast";
import { api, getApiErrorMessage } from "../../lib/api";

interface RestaurantWizardProps {
    onCreated: (restaurant: any) => void;
}

export default function RestaurantWizard({ onCreated }: RestaurantWizardProps) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [cuisine, setCuisine] = useState("");
    const [cuisines, setCuisines] = useState("");
    const [priceRange, setPriceRange] = useState("$$");
    const [location, setLocation] = useState("");
    const [address, setAddress] = useState("");
    const [chef, setChef] = useState("");
    const [tags, setTags] = useState("");
    const [signatureDishes, setSignatureDishes] = useState("");
    const [dietaryOptions, setDietaryOptions] = useState("");
    const [suitableFor, setSuitableFor] = useState("");
    const [openingHours, setOpeningHours] = useState("");
    const [lat, setLat] = useState("");
    const [lng, setLng] = useState("");
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string>("");
    const [availableSlots, setAvailableSlots] = useState<string[]>(["17:00","17:30","18:00","18:30","19:00","19:30","20:00","20:30","21:00","21:30"]);
    const [totalSeats, setTotalSeats] = useState("20");
    const [formLoading, setFormLoading] = useState(false);

    const defaultSlots = ["12:00","13:00","14:00","17:00","17:30","18:00","18:30","19:00","19:30","20:00","20:30","21:00","21:30"];
    const toggleSlot = (slot: string) => setAvailableSlots((prev) => prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot].sort());
    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file) { setImageFile(file); setImagePreview(URL.createObjectURL(file)); } };

    const handleCreateRestaurant = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormLoading(true);
        try {
            const formData = new FormData();
            formData.append("name", name);
            formData.append("description", description);
            formData.append("cuisine", cuisine);
            formData.append("cuisines", cuisines || cuisine);
            formData.append("priceRange", priceRange);
            formData.append("location", location);
            formData.append("address", address);
            formData.append("chef", chef);
            formData.append("tags", tags);
            formData.append("signatureDishes", signatureDishes);
            formData.append("dietaryOptions", dietaryOptions);
            formData.append("suitableFor", suitableFor);
            formData.append("openingHours", openingHours);
            if (lat) formData.append("lat", lat);
            if (lng) formData.append("lng", lng);
            formData.append("availableSlots", availableSlots.join(","));
            formData.append("totalSeats", totalSeats);
            if (imageFile) formData.append("image", imageFile);

            const { data } = await api.post("/owner/restaurant", formData);
            onCreated(data);
            toast.success("Restaurant profile submitted! Awaiting admin approval.");
        } catch (error: any) {
            toast.error(getApiErrorMessage(error, "Failed to register restaurant"));
        } finally {
            setFormLoading(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto bg-white border border-outline-variant/20 p-8 md:p-10 shadow-sm rounded-md space-y-6">
            <div className="text-center space-y-2 pb-6 border-b border-outline-variant/10">
                <Utensils size={36} className="mx-auto text-secondary" />
                <h2 className="font-display text-xl font-medium text-primary">Setup Restaurant Profile</h2>
                <p className="text-xs text-black/55">Create your restaurant profile. It will be reviewed by admin before going live.</p>
            </div>

            <form onSubmit={handleCreateRestaurant} className="space-y-5 text-left">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Restaurant Name"><input required value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="e.g. Himalayan Table" /></Field>
                    <Field label="Primary Cuisine"><input required value={cuisine} onChange={(e) => setCuisine(e.target.value)} className="input" placeholder="Nepali" /></Field>
                </div>
                <Field label="Cuisines (comma separated)"><input value={cuisines} onChange={(e) => setCuisines(e.target.value)} className="input" placeholder="Nepali, Indian" /></Field>
                <Field label="Description"><textarea required rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="input" placeholder="Describe your restaurant..." /></Field>

                <div className="space-y-1">
                    <label className="block text-[10px] font-medium text-black/55 tracking-wider uppercase">Restaurant Cover Image</label>
                    <div className="flex flex-col md:flex-row gap-4 items-center bg-surface-container-low/30 border border-outline-variant/40 p-4 rounded-sm">
                        <div className="relative w-32 h-24 bg-surface border border-outline-variant/30 rounded-sm overflow-hidden shrink-0 flex items-center justify-center">
                            {imagePreview ? <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" /> : <Image size={24} className="text-black/30" />}
                        </div>
                        <div className="grow space-y-2 text-center md:text-left w-full">
                            <p className="text-[11px] text-black/55">Upload a cover photo (JPG/PNG). If Cloudinary is not configured, a placeholder may be used.</p>
                            <label className="inline-flex items-center gap-1.5 px-4 py-2 border border-outline-variant/40 hover:border-primary text-[10px] font-medium tracking-wider uppercase rounded-sm cursor-pointer bg-white">
                                <Upload size={12} /> {imageFile ? "Change Image" : "Upload Image"}
                                <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                            </label>
                            {imageFile && <span className="block text-[10px] text-secondary font-medium">Selected: {imageFile.name}</span>}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Field label="Price Range">
                        <select value={priceRange} onChange={(e) => setPriceRange(e.target.value)} className="input">
                            <option value="$">$ (Casual)</option><option value="$$">$$ (Moderate)</option><option value="$$$">$$$ (Upscale)</option><option value="$$$$">$$$$ (Fine Dining)</option>
                        </select>
                    </Field>
                    <Field label="Location (City/Area)"><input required value={location} onChange={(e) => setLocation(e.target.value)} className="input" placeholder="Kathmandu" /></Field>
                    <Field label="Total Capacity (Seats)"><input type="number" min="1" required value={totalSeats} onChange={(e) => setTotalSeats(e.target.value)} className="input" /></Field>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Address"><input required value={address} onChange={(e) => setAddress(e.target.value)} className="input" placeholder="Street, area" /></Field>
                    <Field label="Executive Chef / Contact Name"><input required value={chef} onChange={(e) => setChef(e.target.value)} className="input" placeholder="Chef name" /></Field>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Latitude (for Near Me)"><input value={lat} onChange={(e) => setLat(e.target.value)} className="input" placeholder="27.7172" /></Field>
                    <Field label="Longitude (for Near Me)"><input value={lng} onChange={(e) => setLng(e.target.value)} className="input" placeholder="85.3240" /></Field>
                </div>
                <Field label="Opening Hours"><input value={openingHours} onChange={(e) => setOpeningHours(e.target.value)} className="input" placeholder="10:00 AM - 10:00 PM" /></Field>
                <Field label="Signature Dishes (comma separated)"><input value={signatureDishes} onChange={(e) => setSignatureDishes(e.target.value)} className="input" placeholder="Momo, Dal Bhat" /></Field>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Dietary Options (comma separated)"><input value={dietaryOptions} onChange={(e) => setDietaryOptions(e.target.value)} className="input" placeholder="vegetarian, vegan, halal" /></Field>
                    <Field label="Suitable For (comma separated)"><input value={suitableFor} onChange={(e) => setSuitableFor(e.target.value)} className="input" placeholder="family, birthday, casual" /></Field>
                </div>
                <Field label="Tags (comma separated)"><input value={tags} onChange={(e) => setTags(e.target.value)} className="input" placeholder="Cozy, Popular" /></Field>

                <div className="space-y-2">
                    <span className="block text-[10px] font-medium text-black/55 tracking-wider uppercase">Available Slots</span>
                    <div className="flex flex-wrap gap-2">
                        {defaultSlots.map((slot) => {
                            const isSelected = availableSlots.includes(slot);
                            return (
                                <button key={slot} type="button" onClick={() => toggleSlot(slot)} className={`py-1.5 px-3 text-[10px] border transition-colors cursor-pointer rounded-sm ${isSelected ? "bg-primary border-primary text-white" : "border-outline-variant/40 text-black/55 hover:border-primary"}`}>{slot}</button>
                            );
                        })}
                    </div>
                </div>

                <button type="submit" disabled={formLoading} className="w-full bg-primary hover:bg-secondary text-white text-xs font-medium tracking-widest uppercase py-3.5 transition-colors cursor-pointer disabled:opacity-60">
                    {formLoading ? "SUBMITTING..." : "REGISTER RESTAURANT"}
                </button>
            </form>
            <style>{`.input{width:100%;background:rgba(245,245,244,.5);border:1px solid rgba(120,120,120,.35);padding:.65rem .75rem;font-size:12px;border-radius:2px}.input:focus{outline:none;border-color:#8b7355}`}</style>
        </div>
    );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return <div className="space-y-1"><label className="block text-[10px] font-medium text-black/55 tracking-wider uppercase">{label}</label>{children}</div>;
}
