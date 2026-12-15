import {randomBytes} from "node:crypto";
import {Document, model, Schema, Types} from "mongoose";

export interface IBooking extends Document {
    user: Types.ObjectId;
    restaurant: Types.ObjectId;
    date: Date;
    time: string;
    guests: number;
    occasion?: string;
    specialRequests?: string;
    status: "confirmed" | "cancelled" | "completed";
    bookingId: string;
    paymentStatus: "unpaid" | "pending" | "paid" | "failed";
    paymentMethod?: "khalti" | "none";
    totalAmount: number; // NPR paisa
    createdAt: Date;
    updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>({
    user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    restaurant: {
        type: Schema.Types.ObjectId,
        ref: "Restaurant",
        required: true,
    },
    date: {
        type: Date,
        required: true,
    },
    time: {
        type: String,
        required: true,
    },
    guests: {
        type: Number,
        required: true,
        min: 1,
    },
    occasion: {
        type: String,
        trim: true,
        default: "",
    },
    specialRequests: {
        type: String,
        trim: true,
        default: "",
    },
    status: {
        type: String,
        enum: ["confirmed", "cancelled", "completed"],
        default: "confirmed",
    },
    bookingId: {
        type: String,
        unique: true,
        default: () => `GR-${randomBytes(4).toString("hex").toUpperCase()}`,
    },
    paymentStatus: {
        type: String,
        enum: ["unpaid", "pending", "paid", "failed"],
        default: "unpaid",
    },
    paymentMethod: {
        type: String,
        enum: ["khalti", "none"],
        default: "none",
    },
    totalAmount: {
        type: Number,
        default: 0,
        min: 0,
    },
}, {
    timestamps: true,
});

export const Booking = model<IBooking>('Booking', BookingSchema);