import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { getCurrentUser } from '@/lib/auth';
import { User } from '@/models/User';
import { Booking } from '@/models/Booking';
import { Review } from '@/models/Review';
import { Reminder } from '@/models/Reminder';

// GET - Fetch user profile
export async function GET() {
    try {
        const currentUser = await getCurrentUser();

        if (!currentUser || currentUser.role !== 'user') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        await connectToDatabase();

        const user = await User.findById(currentUser.id).select('-password');

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        return NextResponse.json({ profile: user });
    } catch (error) {
        console.error('Profile fetch error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// PUT - Update user profile
export async function PUT(request: NextRequest) {
    try {
        const currentUser = await getCurrentUser();

        if (!currentUser || currentUser.role !== 'user') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { name, address, phone } = await request.json();

        if (!name) {
            return NextResponse.json({ error: 'Name is required' }, { status: 400 });
        }

        await connectToDatabase();

        const updatedUser = await User.findByIdAndUpdate(
            currentUser.id,
            { name, address: address || null, phone: phone || null },
            { new: true }
        );

        if (!updatedUser) {
             return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        return NextResponse.json({ message: 'Profile updated successfully' });
    } catch (error) {
        console.error('Profile update error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// DELETE - Delete user account
export async function DELETE() {
    try {
        const currentUser = await getCurrentUser();

        if (!currentUser || currentUser.role !== 'user') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        await connectToDatabase();

        // Delete user
        await User.findByIdAndDelete(currentUser.id);

        // Cascade delete related records
        await Booking.deleteMany({ user_id: currentUser.id });
        await Review.deleteMany({ user_id: currentUser.id });
        await Reminder.deleteMany({ user_id: currentUser.id });

        return NextResponse.json({ message: 'Account deleted successfully' });
    } catch (error) {
        console.error('Account delete error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
