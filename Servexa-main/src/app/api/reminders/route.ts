import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { getCurrentUser } from '@/lib/auth';
import { Reminder } from '@/models/Reminder';
import '@/models/Service';
import '@/models/Provider';

export async function GET() {
    try {
        const user = await getCurrentUser();

        if (!user || user.role !== 'user') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        await connectToDatabase();

        const reminders = await Reminder.find({ user_id: user.id })
            .populate({
                path: 'service_id',
                populate: { path: 'provider_id' }
            })
            .sort({ due_date: 1 });

        const formattedReminders = reminders.map((r: any) => {
            const service = r.service_id;
            const provider = service?.provider_id;

            return {
                id: r._id.toString(),
                user_id: r.user_id.toString(),
                service_id: service?._id?.toString() || '',
                booking_id: r.booking_id?.toString() || '',
                due_date: r.due_date,
                is_completed: 0, // In original structure, this was 0. You can alter Reminders schema if you want to track completion
                created_at: r.createdAt,
                service_name: service?.service_name || 'Unknown',
                category: service?.category || 'Unknown',
                price: service?.price || 0,
                provider_name: provider?.name || 'Unknown'
            };
        });

        return NextResponse.json({ reminders: formattedReminders });
    } catch (error) {
        console.error('Get reminders error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
