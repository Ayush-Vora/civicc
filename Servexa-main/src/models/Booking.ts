import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IBooking extends Document {
  user_id: mongoose.Types.ObjectId;
  service_id: mongoose.Types.ObjectId;
  booking_date: Date;
  time_slot?: string;
  status: 'Pending' | 'Accepted' | 'Completed' | 'Cancelled';
  is_emergency: number;
  extra_charge: number;
  createdAt: Date;
}

const BookingSchema = new Schema<IBooking>({
  user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  service_id: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
  booking_date: { type: Date, required: true },
  time_slot: { type: String, default: null },
  status: { type: String, enum: ['Pending', 'Accepted', 'Completed', 'Cancelled'], default: 'Pending' },
  is_emergency: { type: Number, default: 0 },
  extra_charge: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

export const Booking: Model<IBooking> = mongoose.models.Booking || mongoose.model<IBooking>('Booking', BookingSchema);
