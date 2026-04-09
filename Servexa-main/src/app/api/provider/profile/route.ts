import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { getCurrentUser } from '@/lib/auth';
import { Provider } from '@/models/Provider';
import { Service } from '@/models/Service';
import { Booking } from '@/models/Booking';
import { Review } from '@/models/Review';

// GET - Fetch provider profile
export async function GET() {
    try {
        const currentUser = await getCurrentUser();

        if (!currentUser || currentUser.role !== 'provider') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        await connectToDatabase();

        const provider = await Provider.findById(currentUser.id).select('-password');

        if (!provider) {
            return NextResponse.json({ error: 'Provider not found' }, { status: 404 });
        }

        return NextResponse.json({ profile: provider });
    } catch (error) {
        console.error('Provider profile fetch error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// PUT - Update provider profile
export async function PUT(request: NextRequest) {
    try {
        const currentUser = await getCurrentUser();

        if (!currentUser || currentUser.role !== 'provider') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { name, location, pincode, phone } = await request.json();

        if (!name) {
            return NextResponse.json({ error: 'Name is required' }, { status: 400 });
        }

        await connectToDatabase();

        const updatedProvider = await Provider.findByIdAndUpdate(
            currentUser.id,
            { name, location: location || null, pincode: pincode || null, phone: phone || null },
            { new: true }
        );

        if (!updatedProvider) {
            return NextResponse.json({ error: 'Provider not found' }, { status: 404 });
        }

        return NextResponse.json({ message: 'Profile updated successfully' });
    } catch (error) {
        console.error('Provider profile update error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// DELETE - Remove provider account
export async function DELETE() {
    try {
        const currentUser = await getCurrentUser();

        if (!currentUser || currentUser.role !== 'provider') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        await connectToDatabase();

        // Delete provider
        await Provider.findByIdAndDelete(currentUser.id);

        // Cascade delete related records
        const providerServices = await Service.find({ provider_id: currentUser.id });
        const serviceIds = providerServices.map(s => s._id);

        await Service.deleteMany({ provider_id: currentUser.id });
        await Booking.deleteMany({ service_id: { $in: serviceIds } });
        await Review.deleteMany({ provider_id: currentUser.id });

        return NextResponse.json({ message: 'Account deleted successfully' });
    } catch (error) {
        console.error('Provider profile delete error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
