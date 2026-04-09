import { Calendar, Clock, User, Mail, Wrench, MapPin, Check, X, Zap, Tag, Star } from 'lucide-react';

interface BookingCardProps {
    id: number;
    service_name: string;
    price: number;
    extra_charge?: number;
    booking_date: string;
    time_slot?: string | null;
    status: 'Pending' | 'Accepted' | 'Completed';
    is_emergency?: number | boolean;
    provider_name?: string;
    provider_location?: string;
    customer_name?: string;
    customer_email?: string;
    onStatusUpdate?: (id: number, status: string) => void;
    onCancel?: (id: number) => void;
    onReview?: (id: number) => void;
    isProvider?: boolean;
}

export default function BookingCard({
    id,
    service_name,
    price,
    extra_charge = 0,
    booking_date,
    time_slot,
    status,
    is_emergency = false,
    provider_name,
    provider_location,
    customer_name,
    customer_email,
    onStatusUpdate,
    onCancel,
    onReview,
    isProvider = false,
}: BookingCardProps) {
    const emergency = Boolean(is_emergency);
    const totalAmount = Number(price) + Number(extra_charge);

    const statusClass = {
        Pending:   'badge-pending',
        Accepted:  'badge-accepted',
        Completed: 'badge-completed',
    };

    return (
        <div className={`card p-6 flex flex-col h-full animate-fade-in transition-all duration-300 ${
            emergency
                ? 'border-2 border-rose-400 shadow-lg shadow-rose-100 bg-rose-50/30'
                : 'border border-slate-200'
        }`}>
            {/* Emergency Banner */}
            {emergency && (
                <div className="flex items-center gap-2 bg-rose-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg mb-4 -mx-1 w-fit">
                    <Zap className="w-3.5 h-3.5 fill-white" />
                    EMERGENCY SERVICE
                </div>
            )}

            <div className="flex justify-between items-start mb-4 gap-4 border-b border-slate-100 pb-4">
                <h3 className="text-xl font-semibold text-slate-800 leading-tight">{service_name}</h3>
                <span className={`badge shrink-0 ${statusClass[status]}`}>
                    {status}
                </span>
            </div>

            {/* Price */}
            <div className="mb-5">
                <div className="flex items-center gap-3 flex-wrap">
                    <span className="price-tag text-indigo-600">₹{Number(price).toFixed(2)}</span>
                    {emergency && extra_charge > 0 && (
                        <div className="flex items-center gap-1.5">
                            <span className="text-sm text-slate-400">+</span>
                            <span className="flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-100 px-2 py-0.5 rounded-full">
                                <Zap className="w-3 h-3" />₹{Number(extra_charge).toFixed(0)} Emergency
                            </span>
                        </div>
                    )}
                </div>
                {emergency && extra_charge > 0 && (
                    <div className="flex items-center gap-1.5 mt-1">
                        <Tag className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-sm font-bold text-slate-700">Total: ₹{totalAmount.toFixed(2)}</span>
                    </div>
                )}
            </div>

            <div className="space-y-3 mb-6 flex-grow">
                <div className="flex items-center gap-3 text-slate-600">
                    <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-medium text-sm">
                        {new Date(booking_date).toLocaleDateString('en-US', {
                            weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
                        })}
                    </span>
                </div>

                {time_slot && (
                    <div className="flex items-center gap-3 text-slate-600">
                        <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="font-medium text-sm">{time_slot}</span>
                    </div>
                )}

                {isProvider && customer_name && (
                    <div className="pt-3 mt-3 border-t border-slate-100 space-y-3">
                        <div className="flex items-center gap-3 text-slate-600">
                            <User className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className="font-medium text-sm">{customer_name}</span>
                        </div>
                        <div className="flex items-center gap-3 text-slate-500">
                            <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className="text-sm">{customer_email}</span>
                        </div>
                    </div>
                )}

                {!isProvider && provider_name && (
                    <div className="pt-3 mt-3 border-t border-slate-100 space-y-3">
                        <div className="flex items-center gap-3 text-slate-600">
                            <Wrench className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className="font-medium text-sm">{provider_name}</span>
                        </div>
                        <div className="flex items-start gap-3 text-slate-500">
                            <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            <span className="text-sm leading-snug">{provider_location}</span>
                        </div>
                    </div>
                )}
            </div>

            {/* User: Cancel button */}
            {!isProvider && onCancel && status === 'Pending' && (
                <div className="mt-auto pt-4 border-t border-slate-100">
                    <button
                        onClick={() => onCancel(id)}
                        className="w-full py-2.5 px-4 rounded-full text-rose-600 font-medium border border-rose-200 hover:bg-rose-50 hover:border-rose-300 transition-all duration-200 flex items-center justify-center gap-2 text-sm"
                    >
                        <X className="w-4 h-4" /> Cancel Booking
                    </button>
                </div>
            )}

            {/* User: Review button */}
            {!isProvider && onReview && status === 'Completed' && (
                <div className="mt-auto pt-4 border-t border-slate-100">
                    <button
                        onClick={() => onReview(id)}
                        className="w-full py-2.5 px-4 rounded-xl font-bold bg-slate-900 text-white hover:bg-slate-800 shadow-md transition-all duration-200 flex items-center justify-center gap-2 text-sm"
                    >
                        <Star className="w-4 h-4 text-amber-400 fill-amber-400/20" /> Leave a Review
                    </button>
                </div>
            )}

            {/* Provider: Accept / Complete buttons */}
            {isProvider && onStatusUpdate && status !== 'Completed' && (
                <div className="mt-auto pt-4 border-t border-slate-100 flex gap-3">
                    {status === 'Pending' && (
                        <button
                            onClick={() => onStatusUpdate(id, 'Accepted')}
                            className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-sm ${
                                emergency
                                    ? 'bg-rose-600 text-white hover:bg-rose-700 shadow-rose-200'
                                    : 'btn-primary'
                            }`}
                        >
                            <Check className="w-4 h-4" />
                            {emergency ? '⚡ Accept Now' : 'Accept'}
                        </button>
                    )}
                    {status === 'Accepted' && (
                        <button
                            onClick={() => onStatusUpdate(id, 'Completed')}
                            className="btn-secondary flex-1 py-2.5 text-sm"
                        >
                            <Check className="w-4 h-4" /> Complete
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
