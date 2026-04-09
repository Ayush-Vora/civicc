import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { getCurrentUser } from '@/lib/auth';
import { Booking } from '@/models/Booking';
import '@/models/Service';
import '@/models/Provider';

export async function GET() {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
        }

        if (user.role !== 'user') {
            return NextResponse.json({ error: 'Only customers can view their bookings here' }, { status: 403 });
        }

        await connectToDatabase();

        const rawBookings = await Booking.find({ user_id: user.id })
            .populate({
                path: 'service_id',
                populate: { path: 'provider_id' }
            })
            .sort({ createdAt: -1 });

        const formattedBookings = rawBookings.map((b: any) => {
            const service = b.service_id;
            const provider = service?.provider_id;
            return {
                id: b._id.toString(),
                user_id: b.user_id.toString(),
                service_id: service?._id?.toString() || '',
                booking_date: b.booking_date,
                status: b.status,
                created_at: b.createdAt,
                service_name: service?.service_name || 'Deleted Service',
                price: service?.price || 0,
                provider_id: provider?._id?.toString() || '',
                provider_name: provider?.name || 'Unknown',
                provider_location: provider?.location || 'Unknown'
            };
        });

        return NextResponse.json({ bookings: formattedBookings });
    } catch (error) {
        console.error('User bookings error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
