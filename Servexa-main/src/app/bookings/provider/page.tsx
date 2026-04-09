'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import BookingCard from '@/components/BookingCard';
import { ClipboardList, Loader2, Clock, CheckCircle2, PlayCircle, Zap } from 'lucide-react';

interface Booking {
    id: number;
    service_name: string;
    price: number;
    extra_charge: number;
    booking_date: string;
    time_slot: string | null;
    status: 'Pending' | 'Accepted' | 'Completed';
    is_emergency: number;
    customer_name: string;
    customer_email: string;
}

export default function ProviderBookingsPage() {
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'All' | 'Pending' | 'Accepted' | 'Completed'>('All');
    const router = useRouter();

    useEffect(() => {
        fetchBookings();
    }, []);

    const fetchBookings = async () => {
        try {
            const authRes = await fetch('/api/auth/me');
            if (!authRes.ok) { router.push('/provider/login'); return; }
            const authData = await authRes.json();
            if (authData.user.role !== 'provider') { router.push('/provider/login'); return; }

            const res = await fetch('/api/bookings/provider');
            if (res.ok) {
                const data = await res.json();
                setBookings(data.bookings);
            }
        } catch (error) {
            console.error('Error fetching bookings:', error);
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (bookingId: number, newStatus: string) => {
        try {
            const res = await fetch('/api/bookings', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: bookingId, status: newStatus }),
            });

            if (res.ok) {
                setBookings(bookings.map(b =>
                    b.id === bookingId ? { ...b, status: newStatus as Booking['status'] } : b
                ));
            }
        } catch (error) {
            console.error('Error updating status:', error);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="flex flex-col items-center">
                    <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
                    <p className="text-slate-500 font-medium">Loading bookings...</p>
                </div>
            </div>
        );
    }

    const pendingBookings    = bookings.filter(b => b.status === 'Pending');
    const acceptedBookings   = bookings.filter(b => b.status === 'Accepted');
    const completedBookings  = bookings.filter(b => b.status === 'Completed');
    const emergencyPending   = pendingBookings.filter(b => Boolean(b.is_emergency));

    const displayedBookings = activeTab === 'All' 
        ? bookings 
        : bookings.filter(b => b.status === activeTab);

    return (
        <div className="max-w-6xl mx-auto py-12 px-6">
            <div className="mb-10 text-center sm:text-left">
                <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Manage Bookings</h1>
                <p className="text-slate-500 mt-2 font-medium">Accept, track, and complete customer bookings</p>
            </div>

            {/* Emergency Alert Banner */}
            {emergencyPending.length > 0 && (
                <div className="bg-rose-600 text-white rounded-2xl p-5 mb-8 flex items-center gap-4 shadow-lg shadow-rose-200 animate-fade-in">
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                        <Zap className="w-6 h-6 fill-white" />
                    </div>
                    <div>
                        <p className="font-extrabold text-lg">
                            {emergencyPending.length} Emergency Booking{emergencyPending.length > 1 ? 's' : ''} Waiting!
                        </p>
                        <p className="text-rose-100 text-sm font-medium">
                            These require immediate attention. Please accept them first.
                        </p>
                    </div>
                </div>
            )}

            {/* Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
                {/* Emergency */}
                <div className={`bg-white rounded-3xl p-6 shadow-sm border flex items-center gap-4 relative overflow-hidden group transition-colors ${emergencyPending.length > 0 ? 'border-rose-300 bg-rose-50' : 'border-slate-200'}`}>
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${emergencyPending.length > 0 ? 'bg-rose-100 border-rose-200' : 'bg-slate-100 border-slate-200'}`}>
                        <Zap className={`w-6 h-6 ${emergencyPending.length > 0 ? 'text-rose-600 fill-rose-600' : 'text-slate-400'}`} />
                    </div>
                    <div>
                        <p className={`text-2xl font-black tracking-tight leading-none mb-1 ${emergencyPending.length > 0 ? 'text-rose-700' : 'text-slate-800'}`}>{emergencyPending.length}</p>
                        <p className="text-slate-500 font-semibold text-xs">Emergency</p>
                    </div>
                </div>

                {/* Pending */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex items-center gap-4 relative overflow-hidden group hover:border-amber-300 transition-colors">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center shrink-0 border border-amber-200">
                        <Clock className="w-6 h-6 text-amber-600" />
                    </div>
                    <div>
                        <p className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-1">{pendingBookings.length}</p>
                        <p className="text-slate-500 font-semibold text-xs">Pending</p>
                    </div>
                </div>

                {/* In Progress */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex items-center gap-4 relative overflow-hidden group hover:border-indigo-300 transition-colors">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-100 flex items-center justify-center shrink-0 border border-indigo-200">
                        <PlayCircle className="w-6 h-6 text-indigo-600" />
                    </div>
                    <div>
                        <p className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-1">{acceptedBookings.length}</p>
                        <p className="text-slate-500 font-semibold text-xs">In Progress</p>
                    </div>
                </div>

                {/* Completed */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex items-center gap-4 relative overflow-hidden group hover:border-emerald-300 transition-colors">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center shrink-0 border border-emerald-200">
                        <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div>
                        <p className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-1">{completedBookings.length}</p>
                        <p className="text-slate-500 font-semibold text-xs">Completed</p>
                    </div>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex overflow-x-auto hide-scrollbar gap-2 mb-8 bg-slate-50 p-2 rounded-2xl border border-slate-200 w-fit">
                {(['All', 'Pending', 'Accepted', 'Completed'] as const).map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 whitespace-nowrap ${
                            activeTab === tab
                                ? 'bg-white text-indigo-600 shadow-sm border border-slate-200'
                                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
                        }`}
                    >
                        {tab === 'Accepted' ? 'In Progress' : tab}
                    </button>
                ))}
            </div>

            {bookings.length === 0 ? (
                <div className="card py-16 px-6 text-center border-dashed border-2 border-slate-200 bg-slate-50/50">
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-5 shadow-sm border border-slate-100">
                        <ClipboardList className="w-8 h-8 text-slate-400" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-700 mb-2">No bookings yet.</h3>
                    <p className="text-slate-500 font-medium">Add services to start receiving bookings!</p>
                </div>
            ) : (
                <>
                    {displayedBookings.length === 0 ? (
                         <div className="card py-12 px-6 text-center border-dashed border-2 border-slate-200 bg-slate-50/50">
                             <p className="text-slate-500 font-medium tracking-wide">No {activeTab === 'Accepted' ? 'In Progress' : activeTab === 'All' ? '' : activeTab} bookings found.</p>
                         </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {displayedBookings.map((booking) => (
                                <BookingCard
                                    key={booking.id}
                                    {...booking}
                                    isProvider={true}
                                    onStatusUpdate={updateStatus}
                                />
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
