import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { getCurrentUser } from '@/lib/auth';
import { Booking } from '@/models/Booking';
import { Reminder } from '@/models/Reminder';
import '@/models/Service';

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser();
        const { id } = await params;

        if (!user) {
            return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
        }

        if (user.role !== 'provider') {
            return NextResponse.json({ error: 'Only providers can update booking status' }, { status: 403 });
        }

        const { status } = await request.json();

        const validStatuses = ['Pending', 'Accepted', 'Completed'];
        if (!status || !validStatuses.includes(status)) {
            return NextResponse.json(
                { error: 'Invalid status. Must be: Pending, Accepted, or Completed' },
                { status: 400 }
            );
        }

        await connectToDatabase();

        const booking = await Booking.findById(id).populate('service_id');

        if (!booking) {
            return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
        }

        if ((booking.service_id as any).provider_id.toString() !== user.id) {
            return NextResponse.json({ error: 'Not authorized to update this booking' }, { status: 403 });
        }

        booking.status = status;
        await booking.save();

        // Auto-create reminder if completed
        if (status === 'Completed' && (booking.service_id as any).reminder_days) {
            const reminderDays = (booking.service_id as any).reminder_days;
            const dueDate = new Date();
            dueDate.setDate(dueDate.getDate() + reminderDays);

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

        return NextResponse.json({
            message: 'Booking status updated successfully',
            booking: { id: booking._id.toString(), status }
        });

    } catch (error) {
        console.error('Update booking status error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
