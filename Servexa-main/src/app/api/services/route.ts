import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { getCurrentUser } from '@/lib/auth';
import { Service } from '@/models/Service';
import { Provider } from '@/models/Provider';

/**
 * GET - List all services
 * Supports filtering by category and pincode
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const category = searchParams.get('category');
        const pincode = searchParams.get('pincode');

        await connectToDatabase();

        const query: any = {};

        if (category) {
            query.category = category;
        }

        if (pincode) {
            // Find providers matching exact pincode or matching first 3 prefix (as per old SQL logic)
            const regex = new RegExp(`^${pincode.substring(0, 3)}`);
            const matchingProviders = await Provider.find({
                $or: [
                    { pincode: pincode },
                    { pincode: { $regex: regex } }
                ]
            });
            const providerIds = matchingProviders.map(p => p._id);
            query.provider_id = { $in: providerIds };
        }

        const rawServices = await Service.find(query)
            .populate('provider_id')
            .sort({ createdAt: -1 });

        const mappedServices = rawServices.map(s => {
            const provider: any = s.provider_id;
            return {
                id: s._id.toString(),
                provider_id: provider._id.toString(),
                service_name: s.service_name,
                price: s.price,
                category: s.category,
                description: s.description || '',
                reminder_days: s.reminder_days,
                provider_name: provider.name,
                provider_location: provider.location,
                provider_pincode: provider.pincode
            };
        });

        return NextResponse.json({ services: mappedServices });
    } catch (error) {
        console.error('Get services error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

/**
 * POST - Create a new service
 */
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser();

        if (!user || user.role !== 'provider') {
            return NextResponse.json({ error: 'Unauthorized/Only providers can create' }, { status: 403 });
        }

        const { service_name, price, category, description, reminder_days } = await request.json();

        if (!service_name || !price || !category) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        await connectToDatabase();

        const newService = await Service.create({
            provider_id: user.id,
            service_name,
            price,
            category,
            description: description || null,
            reminder_days: reminder_days || null
        });

        return NextResponse.json({
            message: 'Service created successfully',
            service: {
                id: newService._id.toString(),
                provider_id: user.id,
                service_name,
                price,
                category,
                description: description || null,
                reminder_days: reminder_days || null
            }
        }, { status: 201 });

    } catch (error) {
        console.error('Create service error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

/**
 * PUT - Update a service
 */
export async function PUT(request: NextRequest) {
    try {
        const user = await getCurrentUser();
        if (!user || user.role !== 'provider') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id, service_name, price, category, description, reminder_days } = await request.json();

        if (!id || !service_name || !price || !category) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        await connectToDatabase();

        const updatedService = await Service.findOneAndUpdate(
            { _id: id, provider_id: user.id },
            { service_name, price, category, description, reminder_days },
            { new: true }
        );

        if (!updatedService) {
            return NextResponse.json({ error: 'Service not found or unauthorized' }, { status: 404 });
        }

        return NextResponse.json({ message: 'Service updated successfully' });
    } catch (error) {
        console.error('Update service error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

/**
 * DELETE - Remove a service
 */
export async function DELETE(request: NextRequest) {
    try {
        const user = await getCurrentUser();
        if (!user || user.role !== 'provider') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Service ID required' }, { status: 400 });
        }

        await connectToDatabase();

        const deletedService = await Service.findOneAndDelete({ _id: id, provider_id: user.id });

        if (!deletedService) {
            return NextResponse.json({ error: 'Service not found or unauthorized' }, { status: 404 });
        }

        return NextResponse.json({ message: 'Service deleted successfully' });
    } catch (error) {
        console.error('Delete service error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
