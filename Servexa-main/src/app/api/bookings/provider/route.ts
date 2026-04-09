import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { getCurrentUser } from '@/lib/auth';
import { Booking } from '@/models/Booking';
import { Service } from '@/models/Service';
import '@/models/User';

export async function GET() {
    try {
        const currentUser = await getCurrentUser();

        if (!currentUser) {
            return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
        }

        if (currentUser.role !== 'provider') {
            return NextResponse.json({ error: 'Only providers can view their received bookings' }, { status: 403 });
        }

        await connectToDatabase();

        // 1. Find all services for this provider
        const services = await Service.find({ provider_id: currentUser.id });
        const serviceIds = services.map(s => s._id);

        // 2. Find all bookings for those services
        let bookings = await Booking.find({ service_id: { $in: serviceIds } })
            .populate('service_id')
            .populate('user_id')
            .sort({ is_emergency: -1, createdAt: -1 });

        // 3. Custom Javascript sort for Status ('Pending', 'Accepted', 'Completed')
        const statusOrder: Record<string, number> = { 'Pending': 1, 'Accepted': 2, 'Completed': 3, 'Cancelled': 4 };
        
        bookings = bookings.sort((a, b) => {
            const orderA = statusOrder[a.status] || 99;
            const orderB = statusOrder[b.status] || 99;
            if (orderA !== orderB) return orderA - orderB;
            return 0; // retain existing sort for ties
        });

        const formattedBookings = bookings.map((b: any) => {
            const service = b.service_id;
            const user = b.user_id;
            return {
                id: b._id.toString(),
                user_id: user?._id?.toString() || '',
                service_id: service?._id?.toString() || '',
                booking_date: b.booking_date,
                time_slot: b.time_slot,
                status: b.status,
                is_emergency: b.is_emergency,
                extra_charge: b.extra_charge,
                created_at: b.createdAt,
                service_name: service?.service_name || 'Unknown',
                price: service?.price || 0,
                customer_name: user?.name || 'Unknown',
                customer_email: user?.email || 'Unknown'
            };
        });

        return NextResponse.json({ bookings: formattedBookings });
    } catch (error) {
        console.error('Provider bookings error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
