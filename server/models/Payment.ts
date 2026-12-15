import { Document, model, Schema, Types } from "mongoose";

export interface IPayment extends Document {
  user: Types.ObjectId;
  booking: Types.ObjectId;
  restaurant: Types.ObjectId;
  provider: "khalti";
  amount: number; // in paisa
  currency: string;
  status: "initiated" | "pending" | "paid" | "failed";
  pidx?: string;
  transactionId?: string;
  purchaseOrderId: string;
  purchaseOrderName: string;
  paymentUrl?: string;
  rawInitiateResponse?: unknown;
  rawVerifyResponse?: unknown;
  verifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    booking: { type: Schema.Types.ObjectId, ref: "Booking", required: true },
    restaurant: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true },
    provider: { type: String, enum: ["khalti"], default: "khalti" },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: "NPR" },
    status: { type: String, enum: ["initiated", "pending", "paid", "failed"], default: "initiated" },
    pidx: { type: String, index: true },
    transactionId: { type: String },
    purchaseOrderId: { type: String, required: true },
    purchaseOrderName: { type: String, required: true },
    paymentUrl: { type: String },
    rawInitiateResponse: { type: Schema.Types.Mixed },
    rawVerifyResponse: { type: Schema.Types.Mixed },
    verifiedAt: { type: Date },
  },
  { timestamps: true }
);

export const Payment = model<IPayment>("Payment", PaymentSchema);
export default Payment;
