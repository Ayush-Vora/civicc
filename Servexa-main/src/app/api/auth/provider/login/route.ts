import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Provider } from '@/models/Provider';
import { comparePassword, generateToken, setAuthCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
    try {
        const { email, password } = await request.json();

        if (!email || !password) {
            return NextResponse.json(
                { error: 'Email and password are required' },
                { status: 400 }
            );
        }

        await connectToDatabase();

        const provider = await Provider.findOne({ email });

        if (!provider) {
            return NextResponse.json(
                { error: 'Invalid email or password' },
                { status: 401 }
            );
        }

        const isValidPassword = await comparePassword(password, provider.password!);

        if (!isValidPassword) {
            return NextResponse.json(
                { error: 'Invalid email or password' },
                { status: 401 }
            );
        }

        const token = generateToken({
            id: provider._id.toString(),
            email: provider.email,
            role: 'provider',
            name: provider.name
        });

        await setAuthCookie(token);

        return NextResponse.json({
            message: 'Login successful',
            provider: {
                id: provider._id.toString(),
                name: provider.name,
                email: provider.email,
                category: provider.category,
                location: provider.location,
                role: 'provider'
            }
        });

    } catch (error) {
        console.error('Provider login error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
