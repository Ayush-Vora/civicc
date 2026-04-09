import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IService extends Document {
  provider_id: mongoose.Types.ObjectId;
  service_name: string;
  price: number;
  category: string;
  description?: string;
  reminder_days?: number;
  createdAt: Date;
}

const ServiceSchema = new Schema<IService>({
  provider_id: { type: Schema.Types.ObjectId, ref: 'Provider', required: true },
  service_name: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, required: true },
  description: { type: String, default: null },
  reminder_days: { type: Number, default: null },
  createdAt: { type: Date, default: Date.now }
});

export const Service: Model<IService> = mongoose.models.Service || mongoose.model<IService>('Service', ServiceSchema);
