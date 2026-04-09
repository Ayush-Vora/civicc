import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { User } from '@/models/User';
import { hashPassword, generateToken, setAuthCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
    try {
        const { name, email, password, phone } = await request.json();

        // Validate required fields
        if (!name || !email || !password) {
            return NextResponse.json(
                { error: 'Name, email, and password are required' },
                { status: 400 }
            );
        }

        await connectToDatabase();

        // Check if email already exists
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return NextResponse.json(
                { error: 'Email already registered' },
                { status: 409 }
            );
        }

        // Hash password using bcrypt
        const hashedPassword = await hashPassword(password);

        // INSERT new user into database
        const newUser = await User.create({
            name,
            email,
            password: hashedPassword,
            phone: phone || null
        });

        // Generate JWT token
        const token = generateToken({
            id: newUser._id.toString(),
            email,
            role: 'user',
            name
        });

        // Set HTTP-only cookie
        await setAuthCookie(token);

        return NextResponse.json({
            message: 'Registration successful',
            user: { id: newUser._id.toString(), name, email, role: 'user' }
        }, { status: 201 });

    } catch (error) {
        console.error('Registration error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
