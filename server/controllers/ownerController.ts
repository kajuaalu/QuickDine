import { Response } from "express";
import { v2 as cloudinary } from "cloudinary";
import { AuthRequest } from "../middlewares/auth.js";
import Restaurant from "../models/Restaurant.js";
import { Booking } from "../models/Booking.js";
import { configureCloudinary, isCloudinaryConfigured } from "../config/cloudinary.js";

function parseList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === "string") {
    return value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

function makeSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

const uploadToCloudinary = (fileBuffer: Buffer): Promise<{ secure_url: string }> => {
  configureCloudinary();
  if (!isCloudinaryConfigured()) {
    return Promise.reject(new Error("Image upload is not configured (Cloudinary env missing)"));
  }
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder: "QuickDine" }, (error, result) => {
      if (error) return reject(error);
      if (!result) return reject(new Error("Upload failed"));
      resolve({ secure_url: result.secure_url });
    });
    stream.end(fileBuffer);
  });
};

// GET /api/owner/restaurant
export const getOwnerRestaurant = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user?._id });
    res.json(restaurant || null);
  } catch (error: any) {
    console.error("getOwnerRestaurant error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/owner/restaurant
export const createOwnerRestaurant = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const existing = await Restaurant.findOne({ owner: req.user?._id });
    if (existing) {
      res.status(400).json({ message: "You already have a restaurant registered" });
      return;
    }

    const name = String(req.body?.name || "").trim();
    const description = String(req.body?.description || "").trim();
    const cuisine = String(req.body?.cuisine || "").trim();
    const priceRange = String(req.body?.priceRange || "").trim();
    const location = String(req.body?.location || "").trim();
    const address = String(req.body?.address || "").trim();
    const chef = String(req.body?.chef || "").trim();
    const openingHours = String(req.body?.openingHours || "").trim();
    const totalSeatsNum = Number(req.body?.totalSeats || 20);
    const tags = parseList(req.body?.tags);
    const cuisines = parseList(req.body?.cuisines);
    const signatureDishes = parseList(req.body?.signatureDishes);
    const dietaryOptions = parseList(req.body?.dietaryOptions).map((v) => v.toLowerCase());
    const suitableFor = parseList(req.body?.suitableFor).map((v) => v.toLowerCase());
    const availableSlots = parseList(req.body?.availableSlots);
    const lat = req.body?.lat !== undefined && req.body?.lat !== "" ? Number(req.body.lat) : undefined;
    const lng = req.body?.lng !== undefined && req.body?.lng !== "" ? Number(req.body.lng) : undefined;
    let offers: any[] = [];
    if (typeof req.body?.offers === "string" && req.body.offers.trim()) {
      try { const parsed = JSON.parse(req.body.offers); if (Array.isArray(parsed)) offers = parsed; } catch { /* ignore */ }
    } else if (Array.isArray(req.body?.offers)) {
      offers = req.body.offers;
    }

    if (!name || !description || !cuisine || !priceRange || !location || !address || !chef) {
      res.status(400).json({ message: "Please provide all required fields" });
      return;
    }
    if (!["$", "$$", "$$$", "$$$$"].includes(priceRange)) {
      res.status(400).json({ message: "Invalid price range" });
      return;
    }
    if (!Number.isFinite(totalSeatsNum) || totalSeatsNum < 1) {
      res.status(400).json({ message: "Total seats must be at least 1" });
      return;
    }

    let slug = makeSlug(name);
    if (!slug) slug = `restaurant-${Date.now()}`;
    const slugExists = await Restaurant.findOne({ slug });
    if (slugExists) {
      slug = `${slug}-${Date.now().toString().slice(-5)}`;
    }

    let imageUrl = String(req.body?.image || "").trim();
    if (req.file?.buffer) {
      try {
        const result = await uploadToCloudinary(req.file.buffer);
        imageUrl = result.secure_url;
      } catch (err: any) {
        res.status(400).json({ message: err?.message || "Image upload failed" });
        return;
      }
    }
    if (!imageUrl) {
      // Allow placeholder so demo works without Cloudinary, but prefer real upload.
      imageUrl = "/restaurant_1.png";
    }

    const restaurant = await Restaurant.create({
      name,
      slug,
      description,
      cuisine,
      cuisines: cuisines.length ? cuisines : [cuisine],
      signatureDishes,
      dietaryOptions,
      suitableFor,
      priceRange: priceRange as "$" | "$$" | "$$$" | "$$$$",
      location,
      address,
      coordinates: (Number.isFinite(lat) && Number.isFinite(lng)) ? { lat, lng } : undefined,
      chef,
      openingHours,
      offers,
      image: imageUrl,
      images: imageUrl ? [imageUrl] : [],
      tags,
      availableSlots: availableSlots.length ? availableSlots : ["17:00", "18:00", "19:00", "20:00", "21:00"],
      totalSeats: totalSeatsNum,
      owner: req.user?._id,
      status: "pending",
    });

    res.status(201).json(restaurant);
  } catch (error: any) {
    console.error("createOwnerRestaurant error:", error);
    res.status(500).json({ message: error?.message || "Server error" });
  }
};

// PUT /api/owner/restaurant
export const updateOwnerRestaurant = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user?._id });
    if (!restaurant) {
      res.status(404).json({ message: "Restaurant profile not found" });
      return;
    }

    const { name, description, cuisine, priceRange, location, address, chef, tags, availableSlots, totalSeats, openingHours, lat, lng } = req.body;

    if (name !== undefined) restaurant.name = String(name).trim();
    if (description !== undefined) restaurant.description = String(description).trim();
    if (cuisine !== undefined) {
      restaurant.cuisine = String(cuisine).trim();
      if (!Array.isArray(restaurant.cuisines) || restaurant.cuisines.length === 0) {
        restaurant.cuisines = restaurant.cuisine ? [restaurant.cuisine] : [];
      }
    }
    if (priceRange !== undefined) {
      const pr = String(priceRange);
      if (!["$", "$$", "$$$", "$$$$"].includes(pr)) {
        res.status(400).json({ message: "Invalid price range" });
        return;
      }
      restaurant.priceRange = pr as "$" | "$$" | "$$$" | "$$$$";
    }
    if (location !== undefined) restaurant.location = String(location).trim();
    if (address !== undefined) restaurant.address = String(address).trim();
    if (chef !== undefined) restaurant.chef = String(chef).trim();
    if (openingHours !== undefined) restaurant.openingHours = String(openingHours).trim();
    if (totalSeats !== undefined) {
      const n = Number(totalSeats);
      if (!Number.isFinite(n) || n < 1) {
        res.status(400).json({ message: "Total seats must be at least 1" });
        return;
      }
      restaurant.totalSeats = n;
    }
    if (lat !== undefined && lng !== undefined && lat !== "" && lng !== "") {
      const la = Number(lat); const lo = Number(lng);
      if (Number.isFinite(la) && Number.isFinite(lo)) restaurant.coordinates = { lat: la, lng: lo };
    }

    if (tags !== undefined) restaurant.tags = parseList(tags);
    if (req.body?.cuisines !== undefined) restaurant.cuisines = parseList(req.body.cuisines);
    if (req.body?.signatureDishes !== undefined) restaurant.signatureDishes = parseList(req.body.signatureDishes);
    if (req.body?.dietaryOptions !== undefined) restaurant.dietaryOptions = parseList(req.body.dietaryOptions).map((v: string) => v.toLowerCase());
    if (req.body?.suitableFor !== undefined) restaurant.suitableFor = parseList(req.body.suitableFor).map((v: string) => v.toLowerCase());
    if (req.body?.offers !== undefined) {
      if (typeof req.body.offers === "string" && req.body.offers.trim()) {
        try { const parsed = JSON.parse(req.body.offers); if (Array.isArray(parsed)) (restaurant as any).offers = parsed; } catch { /* ignore invalid JSON */ }
      } else if (Array.isArray(req.body.offers)) {
        (restaurant as any).offers = req.body.offers;
      }
    }
    if (availableSlots !== undefined) {
      const slots = parseList(availableSlots);
      restaurant.availableSlots = slots;
    }

    if (req.file?.buffer) {
      try {
        const result = await uploadToCloudinary(req.file.buffer);
        restaurant.image = result.secure_url;
      } catch (err: any) {
        res.status(400).json({ message: err?.message || "Image upload failed" });
        return;
      }
    } else if (typeof req.body?.image === "string" && req.body.image.trim()) {
      restaurant.image = req.body.image.trim();
    }

    // Keep slug stable to avoid breaking links.

    const updated = await restaurant.save();
    res.json(updated);
  } catch (error: any) {
    console.error("updateOwnerRestaurant error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/owner/bookings
export const getOwnerBookings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user?._id });
    if (!restaurant) {
      res.status(404).json({ message: "Restaurant profile not found" });
      return;
    }

    const bookings = await Booking.find({ restaurant: restaurant._id })
      .populate("user", "name email phone")
      .populate("restaurant", "name slug")
      .sort({ date: -1, time: -1 });

    res.json(bookings);
  } catch (error: any) {
    console.error("getOwnerBookings error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/owner/bookings/:id/status
export const updateBookingStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status } = req.body;
    if (!status || !["confirmed", "cancelled", "completed"].includes(status)) {
      res.status(400).json({ message: "Please provide a valid booking status" });
      return;
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      res.status(404).json({ message: "Booking not found" });
      return;
    }

    const restaurant = await Restaurant.findById(booking.restaurant);
    if (!restaurant) {
      res.status(404).json({ message: "Restaurant not found" });
      return;
    }

    const isOwner = restaurant.owner.toString() === req.user?._id.toString();
    const isAdmin = req.user?.role === "admin";
    if (!isOwner && !isAdmin) {
      res.status(403).json({ message: "Not authorized to manage this booking" });
      return;
    }

    booking.status = status;
    await booking.save();
    const populated = await booking.populate("user", "name email phone");
    res.json(populated);
  } catch (error: any) {
    console.error("updateBookingStatus error:", error);
    res.status(500).json({ message: "Server error" });
  }
};
