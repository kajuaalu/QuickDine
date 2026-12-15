import mongoose, { Schema, Document, Types } from "mongoose";

export interface IOffer {
  title: string;
  description?: string;
  discountPercent?: number;
  validUntil?: Date;
  isActive: boolean;
}

export interface IRestaurant extends Document {
  name: string;
  slug: string;
  description: string;
  cuisine: string;
  cuisines: string[];
  signatureDishes: string[];
  dietaryOptions: string[];
  suitableFor: string[];
  priceRange: "$" | "$$" | "$$$" | "$$$$";
  rating: number;
  reviewCount: number;
  bookingCount: number;
  location: string;
  address: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  image: string;
  images: string[];
  chef: string;
  tags: string[];
  availableSlots: string[];
  openingHours?: string;
  offers: IOffer[];
  featured: boolean;
  exclusive: boolean;
  owner: Types.ObjectId;
  status: "pending" | "approved" | "rejected";
  totalSeats: number;
  createdAt: Date;
  updatedAt: Date;
}

const OfferSchema = new Schema<IOffer>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    discountPercent: { type: Number, min: 0, max: 100 },
    validUntil: { type: Date },
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

const RestaurantSchema = new Schema<IRestaurant>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true },
    cuisine: { type: String, required: true, trim: true },
    cuisines: { type: [String], default: [] },
    signatureDishes: { type: [String], default: [] },
    dietaryOptions: { type: [String], default: [] },
    suitableFor: { type: [String], default: [] },
    priceRange: { type: String, enum: ["$", "$$", "$$$", "$$$$"], required: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    bookingCount: { type: Number, default: 0, min: 0 },
    location: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number },
    },
    image: { type: String, required: true, trim: true },
    images: { type: [String], default: [] },
    chef: { type: String, required: true, trim: true },
    tags: { type: [String], default: [] },
    availableSlots: { type: [String], default: [] },
    openingHours: { type: String, trim: true, default: "" },
    offers: { type: [OfferSchema], default: [] },
    featured: { type: Boolean, default: false },
    exclusive: { type: Boolean, default: false },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    totalSeats: { type: Number, min: 1, default: 20 },
  },
  { timestamps: true }
);

const Restaurant = mongoose.model<IRestaurant>("Restaurant", RestaurantSchema);

export default Restaurant;
