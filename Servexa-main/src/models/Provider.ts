import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IProvider extends Document {
  name: string;
  email: string;
  password?: string;
  category: string;
  location: string;
  pincode?: string;
  role: 'provider';
  createdAt: Date;
}

const ProviderSchema = new Schema<IProvider>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  category: { type: String, required: true },
  location: { type: String, required: true },
  pincode: { type: String, default: null },
  role: { type: String, default: 'provider' },
  createdAt: { type: Date, default: Date.now }
});

export const Provider: Model<IProvider> = mongoose.models.Provider || mongoose.model<IProvider>('Provider', ProviderSchema);
