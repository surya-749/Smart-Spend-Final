import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { startOfMonth } from "date-fns";

export async function GET(req: NextRequest) {
    // Use getToken (reads JWT directly from cookie — more reliable than getServerSession)
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = token.sub;

    try {
        const now = new Date();
        const monthStart = startOfMonth(now);

        // Fetch this month's transactions
        const transactions = await prisma.transaction.findMany({
            where: { userId, date: { gte: monthStart } },
            select: { amount: true, type: true, category: true },
        });

        // All-time balance
        const allTime = await prisma.transaction.findMany({
            where: { userId },
            select: { amount: true, type: true },
        });
        const balance = allTime.reduce(
            (acc, t) => (t.type === "income" ? acc + t.amount : acc - t.amount),
            0
        );

        const income = transactions
            .filter((t) => t.type === "income")
            .reduce((acc, t) => acc + t.amount, 0);

        const expense = transactions
            .filter((t) => t.type === "expense")
            .reduce((acc, t) => acc + t.amount, 0);

        const savingsPct = income > 0 ? ((income - expense) / income) * 100 : 0;

        // Top 2 expense categories
        const catMap: Record<string, number> = {};
        transactions
            .filter((t) => t.type === "expense")
            .forEach((t) => {
                catMap[t.category] = (catMap[t.category] || 0) + t.amount;
            });
        const topCat = Object.entries(catMap)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 2)
            .map(([c, a]) => `${c}:${a.toFixed(0)}`)
            .join(" ");

        // Warning if spending > 80% of income
        const warning =
            income > 0 && expense / income > 0.8
                ? `ALERT:${((expense / income) * 100).toFixed(0)}% USED`
                : "";

        const userName = token.name ?? token.email ?? "User";

        return NextResponse.json({
            balance: parseFloat(balance.toFixed(2)),
            income: parseFloat(income.toFixed(2)),
            expense: parseFloat(expense.toFixed(2)),
            savings_pct: parseFloat(savingsPct.toFixed(1)),
            top_cat: topCat || "No expenses",
            warning,
            name: typeof userName === "string" ? userName.split(" ")[0] : "User",
        });
    } catch (error: any) {
        console.error("[Wallet Data Error]", error?.message);
        return NextResponse.json({ error: "Failed to fetch wallet data" }, { status: 500 });
    }
}
