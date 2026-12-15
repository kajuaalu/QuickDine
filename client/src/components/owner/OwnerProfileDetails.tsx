/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Upload, Image } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";

interface Props { restaurant: any; setRestaurant: (restaurant: any) => void; }

export default function OwnerProfileDetails({ restaurant, setRestaurant }: Props) {
  const [form, setForm] = useState<any>({});
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const defaultSlots = ["12:00","13:00","14:00","17:00","17:30","18:00","18:30","19:00","19:30","20:00","20:30","21:00","21:30"];

  useEffect(() => {
    if (!restaurant) return;
    setForm({
      name: restaurant.name || "", description: restaurant.description || "", cuisine: restaurant.cuisine || "",
      cuisines: (restaurant.cuisines || []).join(", "), priceRange: restaurant.priceRange || "$$",
      location: restaurant.location || "", address: restaurant.address || "", chef: restaurant.chef || "",
      tags: (restaurant.tags || []).join(", "), totalSeats: String(restaurant.totalSeats ?? 20),
      availableSlots: restaurant.availableSlots || [], openingHours: restaurant.openingHours || "",
      signatureDishes: (restaurant.signatureDishes || []).join(", "),
      dietaryOptions: (restaurant.dietaryOptions || []).join(", "),
      suitableFor: (restaurant.suitableFor || []).join(", "),
      lat: restaurant.coordinates?.lat ?? "", lng: restaurant.coordinates?.lng ?? "", offers: Array.isArray(restaurant.offers) ? restaurant.offers : [],
    });
    setImagePreview(restaurant.image || ""); setImageFile(null);
  }, [restaurant]);

  const set = (k: string, v: any) => setForm((p: any) => ({ ...p, [k]: v }));
  const toggleSlot = (slot: string) => setForm((p: any) => ({ ...p, availableSlots: (p.availableSlots || []).includes(slot) ? p.availableSlots.filter((s: string) => s !== slot) : [...(p.availableSlots || []), slot].sort() }));
  const onImage = (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) { setImageFile(f); setImagePreview(URL.createObjectURL(f)); } };

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    try {
      const fd = new FormData();
      ["name","description","cuisine","cuisines","priceRange","location","address","chef","tags","totalSeats","openingHours","signatureDishes","dietaryOptions","suitableFor","lat","lng"].forEach((k) => fd.append(k, String(form[k] ?? "")));
      fd.append("availableSlots", (form.availableSlots || []).join(","));
      fd.append("offers", JSON.stringify(form.offers || []));
      if (imageFile) fd.append("image", imageFile);
      const { data } = await api.put("/owner/restaurant", fd);
      setRestaurant(data);
      toast.success("Profile updated successfully");
    } catch (err) { toast.error(getApiErrorMessage(err, "Update failed")); }
    finally { setSaving(false); }
  };

  const input = "w-full bg-surface-container-low/30 border border-outline-variant/40 px-3 py-2.5 text-xs focus:border-secondary focus:outline-none rounded-sm";
  const label = "block text-[10px] font-medium text-black/55 tracking-wider uppercase";

  return (
    <div className="bg-white border border-outline-variant/20 p-6 md:p-8 rounded-md shadow-sm space-y-6 text-left">
      <h3 className="font-display text-lg font-medium text-primary border-b border-outline-variant/10 pb-4">Update Profile & Capacity</h3>
      <form onSubmit={save} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1"><label className={label}>Restaurant Name</label><input required value={form.name||""} onChange={e=>set("name",e.target.value)} className={input} /></div>
          <div className="space-y-1"><label className={label}>Primary Cuisine</label><input required value={form.cuisine||""} onChange={e=>set("cuisine",e.target.value)} className={input} /></div>
        </div>
        <div className="space-y-1"><label className={label}>Cuisines (comma separated)</label><input value={form.cuisines||""} onChange={e=>set("cuisines",e.target.value)} className={input} /></div>
        <div className="space-y-1"><label className={label}>Description</label><textarea required rows={4} value={form.description||""} onChange={e=>set("description",e.target.value)} className={input} /></div>

        <div className="space-y-1">
          <label className={label}>Restaurant Cover Image</label>
          <div className="flex flex-col md:flex-row gap-4 items-center bg-surface-container-low/30 border border-outline-variant/40 p-4 rounded-sm">
            <div className="relative w-32 h-24 bg-surface border border-outline-variant/30 rounded-sm overflow-hidden shrink-0 flex items-center justify-center">
              {imagePreview ? <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" /> : <Image size={24} className="text-black/30" />}
            </div>
            <div className="grow space-y-2 w-full">
              <p className="text-[11px] text-black/55">Upload JPG/PNG. Saved via backend (Cloudinary when configured).</p>
              <label className="inline-flex items-center gap-1.5 px-4 py-2 border border-outline-variant/40 hover:border-primary text-[10px] font-medium tracking-wider uppercase rounded-sm cursor-pointer bg-white">
                <Upload size={12} /> {imageFile ? "Change Image" : "Upload Image"}<input type="file" accept="image/*" onChange={onImage} className="hidden" />
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1"><label className={label}>Price Range</label><select value={form.priceRange||"$$"} onChange={e=>set("priceRange",e.target.value)} className={input}><option value="$">$ (Casual)</option><option value="$$">$$ (Moderate)</option><option value="$$$">$$$ (Upscale)</option><option value="$$$$">$$$$ (Fine Dining)</option></select></div>
          <div className="space-y-1"><label className={label}>Location (City/Area)</label><input required value={form.location||""} onChange={e=>set("location",e.target.value)} className={input} /></div>
          <div className="space-y-1"><label className={label}>Total Capacity (Seats)</label><input type="number" min="1" required value={form.totalSeats||"20"} onChange={e=>set("totalSeats",e.target.value)} className={input} /></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1"><label className={label}>Address</label><input required value={form.address||""} onChange={e=>set("address",e.target.value)} className={input} /></div>
          <div className="space-y-1"><label className={label}>Chef / Contact Name</label><input required value={form.chef||""} onChange={e=>set("chef",e.target.value)} className={input} /></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1"><label className={label}>Opening Hours</label><input value={form.openingHours||""} onChange={e=>set("openingHours",e.target.value)} className={input} placeholder="10:00 AM - 10:00 PM" /></div>
          <div className="space-y-1"><label className={label}>Latitude</label><input value={form.lat??""} onChange={e=>set("lat",e.target.value)} className={input} /></div>
          <div className="space-y-1"><label className={label}>Longitude</label><input value={form.lng??""} onChange={e=>set("lng",e.target.value)} className={input} /></div>
        </div>
        <div className="space-y-1"><label className={label}>Signature Dishes (comma separated)</label><input value={form.signatureDishes||""} onChange={e=>set("signatureDishes",e.target.value)} className={input} /></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1"><label className={label}>Dietary Options (comma separated)</label><input value={form.dietaryOptions||""} onChange={e=>set("dietaryOptions",e.target.value)} className={input} placeholder="vegetarian, vegan, halal" /></div>
          <div className="space-y-1"><label className={label}>Suitable For (comma separated)</label><input value={form.suitableFor||""} onChange={e=>set("suitableFor",e.target.value)} className={input} placeholder="family, birthday, casual" /></div>
        </div>
        <div className="space-y-1"><label className={label}>Tags (comma separated)</label><input value={form.tags||""} onChange={e=>set("tags",e.target.value)} className={input} /></div>

        <div className="space-y-2 border-t border-outline-variant/10 pt-4">
          <div className="flex items-center justify-between gap-3">
            <span className={label}>Offers (simple editor)</span>
            <button type="button" onClick={()=>set('offers',[...(form.offers||[]),{title:'',description:'',discountPercent:'',isActive:true}])} className="text-[10px] uppercase tracking-wider text-secondary border border-outline-variant/40 px-3 py-1.5 rounded-sm">Add Offer</button>
          </div>
          {(form.offers||[]).length === 0 && <p className="text-[11px] text-black/45">No offers configured.</p>}
          <div className="space-y-3">
            {(form.offers||[]).map((o:any, idx:number) => (
              <div key={idx} className="border border-outline-variant/20 rounded-sm p-3 space-y-2 bg-surface-container-low/20">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input className={input} placeholder="Offer title" value={o.title||''} onChange={e=>{const arr=[...(form.offers||[])]; arr[idx]={...arr[idx], title:e.target.value}; set('offers',arr);}} />
                  <input className={input} placeholder="Discount %" type="number" min="0" max="100" value={o.discountPercent ?? ''} onChange={e=>{const arr=[...(form.offers||[])]; arr[idx]={...arr[idx], discountPercent: e.target.value===''?'':Number(e.target.value)}; set('offers',arr);}} />
                  <label className="flex items-center gap-2 text-xs text-black/60 px-1"><input type="checkbox" checked={o.isActive !== false} onChange={e=>{const arr=[...(form.offers||[])]; arr[idx]={...arr[idx], isActive:e.target.checked}; set('offers',arr);}} /> Active</label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2">
                  <input className={input} placeholder="Description (optional)" value={o.description||''} onChange={e=>{const arr=[...(form.offers||[])]; arr[idx]={...arr[idx], description:e.target.value}; set('offers',arr);}} />
                  <button type="button" onClick={()=>set('offers',(form.offers||[]).filter((_:any,i:number)=>i!==idx))} className="text-[10px] uppercase tracking-wider text-error border border-outline-variant/40 px-3 py-2 rounded-sm">Remove</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className={label}>Available Slots</span>
          <div className="flex flex-wrap gap-2">
            {defaultSlots.map((slot) => { const sel = (form.availableSlots||[]).includes(slot); return <button key={slot} type="button" onClick={()=>toggleSlot(slot)} className={`py-1.5 px-3 text-[10px] border transition-colors cursor-pointer rounded-sm ${sel ? "bg-primary border-primary text-white" : "border-outline-variant/40 text-black/55 hover:border-primary"}`}>{slot}</button>; })}
          </div>
        </div>

        <button type="submit" disabled={saving} className="w-full bg-primary hover:bg-secondary text-white text-xs font-medium tracking-widest uppercase py-3.5 transition-colors cursor-pointer disabled:opacity-60">{saving ? "SAVING..." : "SAVE PROFILE DETAILS"}</button>
      </form>
    </div>
  );
}



