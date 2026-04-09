import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Service } from '@/models/Service';
import '@/models/Provider'; // Ensure Provider model is registered for populate

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        await connectToDatabase();

        const service = await Service.findById(id).populate('provider_id');

        if (!service) {
            return NextResponse.json(
                { error: 'Service not found' },
                { status: 404 }
            );
        }

        const provider: any = service.provider_id;

        const serviceDetail = {
            id: service._id.toString(),
            provider_id: provider._id.toString(),
            service_name: service.service_name,
            price: service.price,
            category: service.category,
            description: service.description || '',
            provider_name: provider.name,
            provider_email: provider.email,
            provider_location: provider.location,
            provider_category: provider.category,
            provider_phone: provider.phone || null
        };

        return NextResponse.json({ service: serviceDetail });
    } catch (error) {
        console.error('Get service error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
