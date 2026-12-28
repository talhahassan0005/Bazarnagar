import { Schema, model, type Document, type Types } from "mongoose";
import { baseSchemaOptions } from "./_base";

export const ANALYTICS_EVENT_TYPES = [
  "store.view",
  "product.view",
  "store.whatsapp_click",
  "product.whatsapp_click",
  "product.add_to_cart",
  "product.buy_now",
  "social.click",
  "search",
] as const;

export type AnalyticsEventType = (typeof ANALYTICS_EVENT_TYPES)[number];

export interface AnalyticsEventDoc extends Document {
  type: AnalyticsEventType;
  storeId?: Types.ObjectId;
  productId?: Types.ObjectId;
  platform?: string;
  createdAt: Date;
}

const analyticsEventSchema = new Schema<AnalyticsEventDoc>(
  {
    type: { type: String, enum: ANALYTICS_EVENT_TYPES, required: true, index: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store", index: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product" },
    platform: String,
  },
  baseSchemaOptions
);

analyticsEventSchema.index({ createdAt: -1 });
analyticsEventSchema.index({ type: 1, createdAt: -1 });

export const AnalyticsEvent = model<AnalyticsEventDoc>("AnalyticsEvent", analyticsEventSchema);
