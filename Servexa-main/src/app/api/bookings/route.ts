import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { getCurrentUser } from '@/lib/auth';
import { Booking } from '@/models/Booking';
import { Service } from '@/models/Service';
import { Reminder } from '@/models/Reminder';

const EMERGENCY_CHARGE = 100;

export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser();

        if (!user || user.role !== 'user') {
            return NextResponse.json({ error: 'Unauthorized/Only customers can create bookings' }, { status: 403 });
        }

        const { service_id, booking_date, time_slot, is_emergency } = await request.json();

        if (!service_id || !booking_date) {
            return NextResponse.json({ error: 'Service ID and booking date are required' }, { status: 400 });
        }

        await connectToDatabase();

        const service = await Service.findById(service_id);
        if (!service) {
            return NextResponse.json({ error: 'Service not found' }, { status: 404 });
        }

        const emergencyFlag = is_emergency ? 1 : 0;
        const extraCharge = is_emergency ? EMERGENCY_CHARGE : 0;

        const booking = await Booking.create({
            user_id: user.id,
            service_id,
            booking_date,
            time_slot: time_slot || null,
            is_emergency: emergencyFlag,
            extra_charge: extraCharge
        });

        return NextResponse.json({
            message: 'Booking created successfully',
            booking: {
                id: booking._id.toString(),
                user_id: user.id,
                service_id,
                booking_date,
                time_slot: time_slot || null,
                is_emergency: emergencyFlag,
                extra_charge: extraCharge,
                status: 'Pending'
            }
        }, { status: 201 });

    } catch (error) {
        console.error('Create booking error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const user = await getCurrentUser();
        if (!user || user.role !== 'provider') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id, status } = await request.json();

        if (!['Accepted', 'Completed'].includes(status)) {
            return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
        }

        await connectToDatabase();

        // Ensure this booking belongs to a service owned by the provider
        const booking = await Booking.findById(id).populate('service_id');
        if (!booking || (booking.service_id as any).provider_id.toString() !== user.id) {
            return NextResponse.json({ error: 'Booking not found or unauthorized' }, { status: 404 });
        }

        booking.status = status;
        await booking.save();

        if (status === 'Completed' && (booking.service_id as any).reminder_days) {
            const reminderDays = (booking.service_id as any).reminder_days;
            const dueDate = new Date();
            dueDate.setDate(dueDate.getDate() + reminderDays);

            // Avoid duplicate reminders
            const existingReminder = await Reminder.findOne({ booking_id: booking._id });
            if (!existingReminder) {
                await Reminder.create({
                    user_id: booking.user_id,
                    service_id: booking.service_id,
                    booking_id: booking._id,
                    due_date: dueDate
                });
            }
        }

        return NextResponse.json({ message: `Booking ${status.toLowerCase()} successfully` });
    } catch (error) {
        console.error('Update booking error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const user = await getCurrentUser();
        if (!user || user.role !== 'user') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Booking ID required' }, { status: 400 });
        }

        await connectToDatabase();

        const deletedBooking = await Booking.findOneAndDelete({ _id: id, user_id: user.id, status: 'Pending' });

        if (!deletedBooking) {
            return NextResponse.json({ error: 'Booking not found, not pending, or unauthorized' }, { status: 404 });
        }

        return NextResponse.json({ message: 'Booking cancelled successfully' });
    } catch (error) {
        console.error('Cancel booking error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
