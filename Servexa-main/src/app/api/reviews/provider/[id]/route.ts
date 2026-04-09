import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Provider } from '@/models/Provider';
import { Review } from '@/models/Review';
import '@/models/User';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        await connectToDatabase();

        const provider = await Provider.findById(id).select('-password');

        if (!provider) {
            return NextResponse.json({ error: 'Provider not found' }, { status: 404 });
        }

        const rawReviews = await Review.find({ provider_id: id })
            .populate('user_id')
            .sort({ createdAt: -1 });

        const formattedReviews = rawReviews.map((r: any) => ({
            id: r._id.toString(),
            user_id: r.user_id?._id?.toString() || '',
            rating: r.rating,
            comment: r.comment || null,
            created_at: r.createdAt,
            reviewer_name: r.user_id?.name || 'Unknown'
        }));

        const totalReviews = formattedReviews.length;
        const avgRating = totalReviews > 0
            ? formattedReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
            : null;

        return NextResponse.json({
            provider: {
                id: provider._id.toString(),
                name: provider.name
            },
            reviews: formattedReviews,
            stats: {
                average_rating: avgRating !== null ? parseFloat(avgRating.toFixed(1)) : null,
                total_reviews: totalReviews
            }
        });

    } catch (error) {
        console.error('Get provider reviews summary error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
