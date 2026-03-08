import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

// GET — return last known wallet GPS coordinates
export async function GET(req: NextRequest) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = token.sub;

    const location = await prisma.walletLocation.findUnique({ where: { userId } });
    if (!location) {
        return NextResponse.json({ location: null });
    }
    return NextResponse.json({ location });
}

// POST — save last known wallet GPS (called on BLE disconnect)
export async function POST(req: NextRequest) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = token.sub;

    const body = await req.json();
    const { lat, lng, address } = body as { lat: number; lng: number; address?: string };

    if (typeof lat !== "number" || typeof lng !== "number") {
        return NextResponse.json({ error: "lat and lng are required numbers" }, { status: 400 });
    }

    const location = await prisma.walletLocation.upsert({
        where: { userId },
        update: { lat, lng, address: address ?? null, savedAt: new Date() },
        create: { userId, lat, lng, address: address ?? null },
    });

    return NextResponse.json({ location });
}
