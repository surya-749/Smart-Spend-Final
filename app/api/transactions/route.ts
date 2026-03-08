import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

// POST — create a new transaction
export async function POST(req: NextRequest) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = token.sub;

    try {
        const body = await req.json();
        const { amount, type, category, description, date } = body as {
            amount: number;
            type: string;
            category: string;
            description?: string;
            date: string;
        };

        if (!amount || !type || !category || !date) {
            return NextResponse.json({ error: "amount, type, category and date are required" }, { status: 400 });
        }
        if (!["income", "expense"].includes(type)) {
            return NextResponse.json({ error: "type must be 'income' or 'expense'" }, { status: 400 });
        }

        const transaction = await prisma.transaction.create({
            data: {
                userId,
                amount: parseFloat(amount.toString()),
                type,
                category,
                description: description ?? null,
                date: new Date(date),
            },
        });

        return NextResponse.json({ transaction }, { status: 201 });
    } catch (err: any) {
        console.error("[Transactions POST Error]", err?.message);
        return NextResponse.json({ error: "Failed to save transaction" }, { status: 500 });
    }
}

// GET — list transactions for the user (most recent 100)
export async function GET(req: NextRequest) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = token.sub;

    try {
        const transactions = await prisma.transaction.findMany({
            where: { userId },
            orderBy: { date: "desc" },
            take: 100,
        });
        return NextResponse.json({ transactions });
    } catch (err: any) {
        console.error("[Transactions GET Error]", err?.message);
        return NextResponse.json({ error: "Failed to fetch transactions" }, { status: 500 });
    }
}

// DELETE — delete a transaction by id
export async function DELETE(req: NextRequest) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = token.sub;

    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get("id");
        if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

        // Ensure the transaction belongs to this user
        const tx = await prisma.transaction.findUnique({ where: { id } });
        if (!tx || tx.userId !== userId) {
            return NextResponse.json({ error: "Not found" }, { status: 404 });
        }

        await prisma.transaction.delete({ where: { id } });
        return NextResponse.json({ success: true });
    } catch (err: any) {
        console.error("[Transactions DELETE Error]", err?.message);
        return NextResponse.json({ error: "Failed to delete transaction" }, { status: 500 });
    }
}
