import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { getCurrentUser } from '@/lib/auth';
import { Review } from '@/models/Review';
import { Booking } from '@/models/Booking';
import { Provider } from '@/models/Provider';
import { Service } from '@/models/Service';

export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
        }

        if (user.role !== 'user') {
            return NextResponse.json({ error: 'Only customers can write reviews' }, { status: 403 });
        }

        const { provider_id, rating, comment } = await request.json();

        if (!provider_id || !rating) {
            return NextResponse.json({ error: 'Provider ID and rating are required' }, { status: 400 });
        }

        if (rating < 1 || rating > 5) {
            return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 });
        }

        await connectToDatabase();

        const provider = await Provider.findById(provider_id);

        if (!provider) {
            return NextResponse.json({ error: 'Provider not found' }, { status: 404 });
        }

        // Check if user has a completed booking with this provider
        const services = await Service.find({ provider_id });
        const serviceIds = services.map(s => s._id);

        const completedBookings = await Booking.find({
            user_id: user.id,
            service_id: { $in: serviceIds },
            status: 'Completed'
        });

        if (completedBookings.length === 0) {
            return NextResponse.json({ error: 'You can only review providers after completing a booking' }, { status: 403 });
        }

        const review = await Review.create({
            user_id: user.id,
            provider_id,
            rating,
            comment: comment || null
        });

        return NextResponse.json({
            message: 'Review submitted successfully',
            review: {
                id: review._id.toString(),
                user_id: user.id,
                provider_id,
                rating,
                comment
            }
        }, { status: 201 });

    } catch (error) {
        console.error('Create review error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
