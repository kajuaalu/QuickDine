import { Router } from "express";
import {
  getFeaturedRestaurants,
  getRestaurantAvailability,
  getRestaurantBySlug,
  getRestaurants,
} from "../controllers/RestaurantController.js";
import { createRestaurantReview, getRestaurantReviews } from "../controllers/reviewController.js";
import { protect } from "../middlewares/auth.js";

const restaurantRouter = Router();

restaurantRouter.get("/", getRestaurants);
restaurantRouter.get("/featured", getFeaturedRestaurants);
restaurantRouter.get("/:id/reviews", getRestaurantReviews);
restaurantRouter.post("/:id/reviews", protect, createRestaurantReview);
restaurantRouter.get("/:id/availability", getRestaurantAvailability);
restaurantRouter.get("/:slug", getRestaurantBySlug);

export default restaurantRouter;
