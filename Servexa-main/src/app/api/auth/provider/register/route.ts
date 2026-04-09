import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Provider } from '@/models/Provider';
import { hashPassword, generateToken, setAuthCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
    try {
        const { name, email, password, category, location, pincode } = await request.json();

        if (!name || !email || !password || !category || !location) {
            return NextResponse.json(
                { error: 'All fields are required' },
                { status: 400 }
            );
        }

        await connectToDatabase();

        const existingProvider = await Provider.findOne({ email });

        if (existingProvider) {
            return NextResponse.json(
                { error: 'Email already registered' },
                { status: 409 }
            );
        }

        const hashedPassword = await hashPassword(password);

        const newProvider = await Provider.create({
            name,
            email,
            password: hashedPassword,
            category,
            location,
            pincode: pincode || null
        });

        const token = generateToken({
            id: newProvider._id.toString(),
            email,
            role: 'provider',
            name
        });

        await setAuthCookie(token);

        return NextResponse.json({
            message: 'Registration successful',
            provider: { id: newProvider._id.toString(), name, email, category, location, pincode, role: 'provider' }
        }, { status: 201 });

    } catch (error) {
        console.error('Provider Registration error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
