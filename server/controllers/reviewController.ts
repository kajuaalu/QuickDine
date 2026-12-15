import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middlewares/auth.js";
import Restaurant from "../models/Restaurant.js";
import { Review } from "../models/Review.js";
import { Booking } from "../models/Booking.js";

async function recalcRestaurantRating(restaurantId: string) {
  const stats = await Review.aggregate([
    { $match: { restaurant: new mongoose.Types.ObjectId(restaurantId) } },
    { $group: { _id: "$restaurant", avgRating: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const avgRating = stats[0]?.avgRating ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const reviewCount = stats[0]?.count || 0;
  await Restaurant.findByIdAndUpdate(restaurantId, { rating: avgRating, reviewCount });
  return { rating: avgRating, reviewCount };
}

// GET /api/restaurants/:id/reviews
export const getRestaurantReviews = async (req: any, res: Response): Promise<void> => {
  try {
    const restaurant = await Restaurant.findById(req.params.id).select("_id");
    if (!restaurant) {
      res.status(404).json({ message: "Restaurant not found" });
      return;
    }
    const reviews = await Review.find({ restaurant: restaurant._id })
      .populate("user", "name")
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    console.error("getRestaurantReviews error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/restaurants/:id/reviews
export const createRestaurantReview = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      res.status(404).json({ message: "Restaurant not found" });
      return;
    }
    if (restaurant.status !== "approved") {
      res.status(400).json({ message: "Reviews are only allowed for approved restaurants" });
      return;
    }

    const rating = Number(req.body?.rating);
    const comment = String(req.body?.comment || "").trim();
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ message: "Rating must be between 1 and 5" });
      return;
    }

    // Reasonable rule: only users with a confirmed/completed booking can review (prevents spam).
    const eligibleBooking = await Booking.findOne({
      user: req.user._id,
      restaurant: restaurant._id,
      status: { $in: ["confirmed", "completed"] },
    });
    if (!eligibleBooking && req.user.role !== "admin") {
      res.status(403).json({ message: "You can review only after booking this restaurant" });
      return;
    }

    const existing = await Review.findOne({ user: req.user._id, restaurant: restaurant._id });
    if (existing) {
      existing.rating = rating;
      existing.comment = comment;
      await existing.save();
      const stats = await recalcRestaurantRating(restaurant._id.toString());
      res.json({ review: await existing.populate("user", "name"), ...stats, updated: true });
      return;
    }

    const review = await Review.create({
      user: req.user._id,
      restaurant: restaurant._id,
      rating,
      comment,
    });
    const stats = await recalcRestaurantRating(restaurant._id.toString());
    res.status(201).json({ review: await review.populate("user", "name"), ...stats, created: true });
  } catch (error: any) {
    if (error?.code === 11000) {
      res.status(409).json({ message: "You have already reviewed this restaurant" });
      return;
    }
    console.error("createRestaurantReview error:", error);
    res.status(500).json({ message: "Server error" });
  }
};
