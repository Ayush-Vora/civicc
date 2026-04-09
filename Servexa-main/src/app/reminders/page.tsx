'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
    Bell, BellOff, CheckCircle2, Clock, Loader2, 
    RotateCcw, Calendar, AlertCircle, Inbox, 
    ArrowRight, Tag
} from 'lucide-react';

interface Reminder {
    id: number;
    service_id: number;
    booking_id: number;
    due_date: string;
    is_completed: number;
    created_at: string;
    service_name: string;
    category: string;
    price: number;
    provider_name: string;
}

function getDaysUntilDue(dueDate: string): number {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    const diff = due.getTime() - now.getTime();
    return Math.round(diff / (1000 * 60 * 60 * 24));
}

function getDueLabel(days: number): { label: string; color: string } {
    if (days < 0) return { label: `Overdue by ${Math.abs(days)} day${Math.abs(days) !== 1 ? 's' : ''}`, color: 'text-rose-600' };
    if (days === 0) return { label: 'Due Today!', color: 'text-amber-600' };
    if (days <= 3) return { label: `Due in ${days} day${days !== 1 ? 's' : ''}`, color: 'text-amber-500' };
    if (days <= 7) return { label: `Due in ${days} days`, color: 'text-indigo-600' };
    return { label: `Due in ${days} days`, color: 'text-slate-500' };
}

export default function RemindersPage() {
    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [loading, setLoading] = useState(true);
    const [completing, setCompleting] = useState<number | null>(null);
    const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('pending');
    const router = useRouter();

    useEffect(() => {
        fetchReminders();
    }, []);

    const fetchReminders = async () => {
        try {
            const authRes = await fetch('/api/auth/me');
            if (!authRes.ok) {
                router.push('/login');
                return;
            }

            const res = await fetch('/api/reminders');
            if (res.ok) {
                const data = await res.json();
                setReminders(data.reminders);
            } else if (res.status === 500) {
                // Table doesn't exist yet — show empty state
                setReminders([]);
            }
        } catch (error) {
            console.error('Error fetching reminders:', error);
        } finally {
            setLoading(false);
        }
    };

    const markComplete = async (id: number) => {
        setCompleting(id);
        try {
            const res = await fetch(`/api/reminders/${id}`, { method: 'PATCH' });
            if (res.ok) {
                setReminders(reminders.map(r => r.id === id ? { ...r, is_completed: 1 } : r));
            }
        } catch (error) {
            console.error('Error completing reminder:', error);
        } finally {
            setCompleting(null);
        }
    };

    const filteredReminders = reminders.filter(r => {
        if (filter === 'pending') return r.is_completed === 0;
        if (filter === 'completed') return r.is_completed === 1;
        return true;
    });

    const pendingCount = reminders.filter(r => r.is_completed === 0).length;
    const overdueCount = reminders.filter(r => r.is_completed === 0 && getDaysUntilDue(r.due_date) < 0).length;

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="flex flex-col items-center">
                    <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
                    <p className="text-slate-500 font-medium">Loading your reminders...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto py-12 px-6">
            {/* Header */}
            <div className="mb-10">
                <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center">
                        <Bell className="w-5 h-5" />
                    </div>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Smart Reminders</h1>
                </div>
                <p className="text-slate-500 font-medium ml-13">
                    Never miss a service! We'll remind you when it's time to re-book.
                </p>
            </div>

            {/* Stats Row */}
            {reminders.length > 0 && (
                <div className="grid grid-cols-3 gap-4 mb-8">
                    <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm text-center">
                        <p className="text-3xl font-extrabold text-slate-900">{reminders.length}</p>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">Total</p>
                    </div>
                    <div className="bg-indigo-50 rounded-2xl p-4 border border-indigo-100 text-center">
                        <p className="text-3xl font-extrabold text-indigo-700">{pendingCount}</p>
                        <p className="text-xs font-semibold text-indigo-500 uppercase tracking-wider mt-1">Pending</p>
                    </div>
                    <div className={`rounded-2xl p-4 border text-center ${overdueCount > 0 ? 'bg-rose-50 border-rose-100' : 'bg-emerald-50 border-emerald-100'}`}>
                        <p className={`text-3xl font-extrabold ${overdueCount > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{overdueCount}</p>
                        <p className={`text-xs font-semibold uppercase tracking-wider mt-1 ${overdueCount > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>Overdue</p>
                    </div>
                </div>
            )}

            {/* Overdue Alert */}
            {overdueCount > 0 && (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                        <p className="font-bold text-rose-800">You have {overdueCount} overdue reminder{overdueCount !== 1 ? 's' : ''}</p>
                        <p className="text-rose-600 text-sm">Consider re-booking these services soon.</p>
                    </div>
                </div>
            )}

            {/* Filter Tabs */}
            <div className="flex gap-2 mb-6">
                {(['all', 'pending', 'completed'] as const).map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setFilter(tab)}
                        className={`px-4 py-2 rounded-xl text-sm font-bold capitalize transition-all ${
                            filter === tab 
                                ? 'bg-slate-900 text-white shadow-sm' 
                                : 'bg-white text-slate-500 border border-slate-200 hover:border-slate-300'
                        }`}
                    >
                        {tab}
                        {tab === 'pending' && pendingCount > 0 && (
                            <span className={`ml-2 px-1.5 py-0.5 rounded-full text-xs ${filter === 'pending' ? 'bg-white text-slate-900' : 'bg-indigo-100 text-indigo-700'}`}>
                                {pendingCount}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Reminder List */}
            {filteredReminders.length === 0 ? (
                <div className="card py-16 px-6 text-center border-dashed border-2 border-slate-200 bg-slate-50/50">
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-5 shadow-sm border border-slate-100">
                        {filter === 'completed' ? (
                            <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                        ) : (
                            <BellOff className="w-8 h-8 text-slate-400" />
                        )}
                    </div>
                    <h3 className="text-xl font-bold text-slate-700 mb-2">
                        {filter === 'completed' ? 'No completed reminders' : 
                         filter === 'pending' ? 'No pending reminders' : 'No reminders yet'}
                    </h3>
                    <p className="text-slate-500 mb-6 font-medium">
                        {filter === 'all' 
                            ? 'Reminders are created automatically when a service with a reminder interval is completed.'
                            : `Switch to "all" to see all reminders.`}
                    </p>
                    <Link
                        href="/services"
                        className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition shadow-sm inline-flex items-center gap-2"
                    >
                        Browse Services <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredReminders.map((reminder) => {
                        const daysUntil = getDaysUntilDue(reminder.due_date);
                        const dueInfo = getDueLabel(daysUntil);
                        const isCompleted = reminder.is_completed === 1;

                        return (
                            <div
                                key={reminder.id}
                                className={`bg-white rounded-2xl p-6 border transition-all duration-300 ${
                                    isCompleted 
                                        ? 'border-slate-100 opacity-60' 
                                        : daysUntil < 0 
                                            ? 'border-rose-200 shadow-sm shadow-rose-50' 
                                            : daysUntil <= 3 
                                                ? 'border-amber-200 shadow-sm shadow-amber-50'
                                                : 'border-slate-200 shadow-sm hover:shadow-md'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1 min-w-0">
                                        {/* Service Info */}
                                        <div className="flex items-center gap-2 flex-wrap mb-1">
                                            <h3 className={`text-lg font-bold tracking-tight ${isCompleted ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                                                {reminder.service_name}
                                            </h3>
                                            <span className="badge badge-category">{reminder.category}</span>
                                            {isCompleted && (
                                                <span className="flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-semibold">
                                                    <CheckCircle2 className="w-3 h-3" /> Done
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-sm text-slate-500 font-medium mb-3">by {reminder.provider_name}</p>

                                        {/* Due Date */}
                                        <div className="flex items-center gap-4 flex-wrap">
                                            <div className="flex items-center gap-1.5 text-sm">
                                                <Calendar className="w-4 h-4 text-slate-400" />
                                                <span className="text-slate-600 font-medium">
                                                    {new Date(reminder.due_date).toLocaleDateString('en-IN', {
                                                        day: 'numeric', month: 'short', year: 'numeric'
                                                    })}
                                                </span>
                                            </div>
                                            {!isCompleted && (
                                                <div className={`flex items-center gap-1.5 text-sm font-bold ${dueInfo.color}`}>
                                                    <Clock className="w-4 h-4" />
                                                    {dueInfo.label}
                                                </div>
                                            )}
                                            <div className="flex items-center gap-1.5 text-sm text-slate-500">
                                                <Tag className="w-4 h-4" />
                                                ₹{Number(reminder.price).toFixed(2)}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    {!isCompleted && (
                                        <div className="flex flex-col gap-2 shrink-0">
                                            <Link
                                                href={`/services/${reminder.service_id}`}
                                                className="inline-flex items-center gap-1.5 bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-indigo-700 transition shadow-sm"
                                            >
                                                <RotateCcw className="w-4 h-4" /> Book Again
                                            </Link>
                                            <button
                                                onClick={() => markComplete(reminder.id)}
                                                disabled={completing === reminder.id}
                                                className="inline-flex items-center justify-center gap-1.5 bg-slate-100 text-slate-600 px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-200 transition"
                                            >
                                                {completing === reminder.id ? (
                                                    <><Loader2 className="w-4 h-4 animate-spin" /> ...</>
                                                ) : (
                                                    <><CheckCircle2 className="w-4 h-4" /> Done</>
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
