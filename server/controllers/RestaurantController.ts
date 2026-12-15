import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import Restaurant from "../models/Restaurant.js";
import User from "../models/User.js";
import { Booking } from "../models/Booking.js";
import { Review } from "../models/Review.js";

function asArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === "string" && value.trim()) {
    // support comma-separated or repeated
    return value.split(",").map((v) => v.trim()).filter(Boolean);
  }
  return [];
}

function parseNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function hasActiveOffer(restaurant: any) {
  const now = new Date();
  return Array.isArray(restaurant.offers) && restaurant.offers.some((o: any) => {
    if (!o || o.isActive === false) return false;
    if (!o.validUntil) return true;
    return new Date(o.validUntil) >= now;
  });
}

function computeValueScore(r: any) {
  const priceRank: Record<string, number> = { "$": 1, "$$": 2, "$$$": 3, "$$$$": 4 };
  const p = priceRank[r.priceRange] || 3;
  const rating = Number(r.rating || 0);
  const reviews = Number(r.reviewCount || 0);
  // Higher rating, more reviews, lower price => better value
  return rating * 2 + Math.min(reviews, 50) / 50 - p * 0.6;
}

function computePopularityScore(r: any) {
  const rating = Number(r.rating || 0);
  const reviews = Number(r.reviewCount || 0);
  const bookings = Number(r.bookingCount || 0);
  const featuredBoost = r.featured ? 2 : 0;
  const exclusiveBoost = r.exclusive ? 1 : 0;
  return bookings * 2 + reviews * 0.3 + rating * 1.5 + featuredBoost + exclusiveBoost;
}

// GET /api/restaurants
export const getRestaurants = async (req: Request, res: Response): Promise<void> => {
  try {
    const search = String(req.query.search || "").trim();
    const location = String(req.query.location || "").trim();
    const cuisineFilters = asArray(req.query.cuisine);
    const dietaryFilters = asArray(req.query.dietary).map((v) => v.toLowerCase());
    const occasionFilters = asArray(req.query.occasion).map((v) => v.toLowerCase());
    const suitableForFilters = asArray(req.query.suitableFor).map((v) => v.toLowerCase());
    const occasionAll = [...occasionFilters, ...suitableForFilters];
    const dish = String(req.query.dish || "").trim();
    const priceRanges = asArray(req.query.priceRange);
    const minRating = parseNumber(req.query.rating ?? req.query.minRating);
    const minReviews = parseNumber(req.query.minReviews);
    const hasOffers = String(req.query.hasOffers || "").toLowerCase() === "true";
    const sort = String(req.query.sort || "newest");
    const lat = parseNumber(req.query.lat);
    const lng = parseNumber(req.query.lng);
    const radiusKm = parseNumber(req.query.radiusKm);

    const query: any = { status: "approved" };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { cuisine: { $regex: search, $options: "i" } },
        { cuisines: { $regex: search, $options: "i" } },
        { tags: { $regex: search, $options: "i" } },
        { location: { $regex: search, $options: "i" } },
        { address: { $regex: search, $options: "i" } },
        { signatureDishes: { $regex: search, $options: "i" } },
      ];
    }

    if (location) {
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { location: { $regex: location, $options: "i" } },
          { address: { $regex: location, $options: "i" } },
        ],
      });
    }

    if (cuisineFilters.length > 0) {
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { cuisine: { $in: cuisineFilters.map((c) => new RegExp(`^${c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")) } },
          { cuisines: { $in: cuisineFilters.map((c) => new RegExp(`^${c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")) } },
        ],
      });
    }

    if (dietaryFilters.length > 0) {
      query.dietaryOptions = { $in: dietaryFilters.map((d) => new RegExp(`^${d.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")) };
    }

    if (occasionAll.length > 0) {
      query.suitableFor = { $in: occasionAll.map((o) => new RegExp(`^${o.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")) };
    }

    if (dish) {
      query.signatureDishes = { $regex: dish, $options: "i" };
    }

    if (priceRanges.length > 0) {
      query.priceRange = { $in: priceRanges };
    }

    if (minRating !== undefined) {
      query.rating = { $gte: minRating };
    }

    if (minReviews !== undefined) {
      query.reviewCount = { $gte: minReviews };
    }

    if (hasOffers) {
      query.offers = {
        $elemMatch: {
          isActive: true,
          $or: [{ validUntil: { $exists: false } }, { validUntil: null }, { validUntil: { $gte: new Date() } }],
        },
      };
    }

    let restaurants = await Restaurant.find(query).lean();

    // Near me / distance filter (post-query for demo simplicity)
    if (lat !== undefined && lng !== undefined) {
      restaurants = restaurants.map((r: any) => {
        const rLat = r?.coordinates?.lat;
        const rLng = r?.coordinates?.lng;
        const distanceKm =
          typeof rLat === "number" && typeof rLng === "number" ? haversineKm(lat, lng, rLat, rLng) : undefined;
        return { ...r, distanceKm };
      });
      if (radiusKm !== undefined) {
        restaurants = restaurants.filter((r: any) => typeof r.distanceKm === "number" && r.distanceKm <= radiusKm);
      }
    }

    // Sorting
    restaurants.sort((a: any, b: any) => {
      switch (sort) {
        case "rating":
          return (b.rating || 0) - (a.rating || 0) || (b.reviewCount || 0) - (a.reviewCount || 0);
        case "price_low": {
          const rank: any = { "$": 1, "$$": 2, "$$$": 3, "$$$$": 4 };
          return (rank[a.priceRange] || 0) - (rank[b.priceRange] || 0);
        }
        case "price_high": {
          const rank: any = { "$": 1, "$$": 2, "$$$": 3, "$$$$": 4 };
          return (rank[b.priceRange] || 0) - (rank[a.priceRange] || 0);
        }
        case "popular":
          return computePopularityScore(b) - computePopularityScore(a);
        case "value":
          return computeValueScore(b) - computeValueScore(a);
        case "distance":
          return (a.distanceKm ?? Number.POSITIVE_INFINITY) - (b.distanceKm ?? Number.POSITIVE_INFINITY);
        case "newest":
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

    // Add computed flags for frontend convenience
    const result = restaurants.map((r: any) => ({
      ...r,
      hasActiveOffer: hasActiveOffer(r),
      popularityScore: computePopularityScore(r),
      valueScore: computeValueScore(r),
    }));

    res.json(result);
  } catch (error: any) {
    console.error("getRestaurants error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/restaurants/featured
export const getFeaturedRestaurants = async (_req: Request, res: Response): Promise<void> => {
  try {
    const approved = await Restaurant.find({ status: "approved" }).lean();
    const withScores = approved.map((r: any) => ({
      ...r,
      hasActiveOffer: hasActiveOffer(r),
      popularityScore: computePopularityScore(r),
    }));

    const featured = withScores.filter((r: any) => r.featured).slice(0, 6);
    const exclusive = withScores.filter((r: any) => r.exclusive).slice(0, 6);
    const popular = [...withScores].sort((a: any, b: any) => b.popularityScore - a.popularityScore).slice(0, 6);
    const offers = withScores.filter((r: any) => r.hasActiveOffer).slice(0, 6);

    res.json({ featured, exclusive, popular, offers });
  } catch (error: any) {
    console.error("getFeaturedRestaurants error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/restaurants/:slug
export const getRestaurantBySlug = async (req: Request, res: Response): Promise<void> => {
  try {
    const restaurant = await Restaurant.findOne({ slug: req.params.slug }).lean();
    if (!restaurant) {
      res.status(404).json({ message: "Restaurant not found" });
      return;
    }

    if ((restaurant as any).status !== "approved") {
      let isAuthorized = false;
      if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
        try {
          const token = req.headers.authorization.split(" ")[1];
          const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: string };
          const user = await User.findById(decoded.id);
          if (
            user &&
            (user.role === "admin" ||
              (user.role === "owner" && (restaurant as any).owner?.toString() === user._id.toString()))
          ) {
            isAuthorized = true;
          }
        } catch {
          // ignore auth errors for public detail lookup
        }
      }
      if (!isAuthorized) {
        res.status(404).json({ message: "Restaurant not found" });
        return;
      }
    }

    const reviews = await Review.find({ restaurant: (restaurant as any)._id })
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json({
      ...restaurant,
      hasActiveOffer: hasActiveOffer(restaurant),
      popularityScore: computePopularityScore(restaurant),
      valueScore: computeValueScore(restaurant),
      reviews,
    });
  } catch (error: any) {
    console.error("getRestaurantBySlug error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/restaurants/:id/availability?date=YYYY-MM-DD
export const getRestaurantAvailability = async (req: Request, res: Response): Promise<void> => {
  try {
    const date = String(req.query.date || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ message: "Please provide a valid date (YYYY-MM-DD)" });
      return;
    }

    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      res.status(404).json({ message: "Restaurant not found" });
      return;
    }

    const bookingDate = new Date(`${date}T00:00:00.000Z`);

    const bookings = await Booking.find({
      restaurant: restaurant._id,
      date: bookingDate,
      status: "confirmed",
    });

    const availability = restaurant.availableSlots.map((slot) => {
      const bookedSeats = bookings
        .filter((b) => b.time === slot)
        .reduce((sum, b) => sum + b.guests, 0);
      const totalSeats = restaurant.totalSeats || 20;
      const availableSeats = Math.max(0, totalSeats - bookedSeats);
      return {
        time: slot,
        availableSeats,
        isAvailable: availableSeats > 0,
      };
    });

    res.json({ date, totalSeats: restaurant.totalSeats || 20, slots: availability });
  } catch (error: any) {
    console.error("getRestaurantAvailability error:", error);
    res.status(500).json({ message: "Server error" });
  }
};
