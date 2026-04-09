import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IReminder extends Document {
  user_id: mongoose.Types.ObjectId;
  service_id: mongoose.Types.ObjectId;
  booking_id?: mongoose.Types.ObjectId;
  due_date: Date;
  createdAt: Date;
}

const ReminderSchema = new Schema<IReminder>({
  user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  service_id: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
  booking_id: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
  due_date: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now }
});

export const Reminder: Model<IReminder> = mongoose.models.Reminder || mongoose.model<IReminder>('Reminder', ReminderSchema);
