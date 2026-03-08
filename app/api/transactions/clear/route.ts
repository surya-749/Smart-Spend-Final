import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

// DELETE — clear all transactions for the user
export async function DELETE(req: NextRequest) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    try {
        await prisma.transaction.deleteMany({ where: { userId: token.sub } });
        return NextResponse.json({ success: true });
    } catch (err: any) {
        console.error("[Clear Transactions Error]", err?.message);
        return NextResponse.json({ error: "Failed to clear data" }, { status: 500 });
    }
}
