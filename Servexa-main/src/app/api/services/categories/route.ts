import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Service } from '@/models/Service';

export async function GET() {
    try {
        await connectToDatabase();
        
        const categories = await Service.distinct('category');
        
        return NextResponse.json({
            categories: categories.sort()
        });
    } catch (error) {
        console.error('Get categories error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
