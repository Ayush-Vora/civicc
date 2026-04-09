import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Review } from '@/models/Review';
import '@/models/User';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ providerId: string }> }
) {
    try {
        const { providerId } = await params;

        await connectToDatabase();

        const reviews = await Review.find({ provider_id: providerId })
            .populate('user_id')
            .sort({ createdAt: -1 });

        const formattedReviews = reviews.map((r: any) => ({
            id: r._id.toString(),
            rating: r.rating,
            comment: r.comment || null,
            created_at: r.createdAt,
            reviewer_name: r.user_id?.name || 'Unknown'
        }));

        const avgRating = formattedReviews.length > 0
            ? formattedReviews.reduce((sum, r) => sum + r.rating, 0) / formattedReviews.length
            : 0;

        return NextResponse.json({
            reviews: formattedReviews,
            averageRating: Math.round(avgRating * 10) / 10,
            totalReviews: formattedReviews.length
        });
    } catch (error) {
        console.error('Get provider reviews error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
