import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { startOfMonth, endOfMonth, subMonths } from "date-fns";

export async function GET(req: Request) {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
  
    try {
        const now = new Date();
        const startOfCurrentMonth = startOfMonth(now);
        const endOfCurrentMonth = endOfMonth(now);

        // 6 months ago
        const sixMonthsAgo = subMonths(now, 5); // 5 months + current

        // Fetch transactions for the last 6 months for trends
        const recentTransactions = await prisma.transaction.findMany({
            where: {
                userId,
                date: {
                    gte: startOfMonth(sixMonthsAgo)
                }
            },
            orderBy: { date: 'asc' }
        });

        // 1. Total Balance (All time)
        // We need all transactions for this, not just recent
        // Optimization: separate query or just use aggregate
        const balanceAgg = await prisma.transaction.findMany({
            where: { userId },
            select: { amount: true, type: true }
        });

        const totalBalance = balanceAgg.reduce((acc, curr) => {
            return curr.type === 'income' ? acc + curr.amount : acc - curr.amount;
        }, 0);

        // 2. Monthly Stats for Current Month
        const currentMonthTransactions = recentTransactions.filter(t =>
            t.date >= startOfCurrentMonth && t.date <= endOfCurrentMonth
        );

        const monthlyIncome = currentMonthTransactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);

        const monthlyExpenses = currentMonthTransactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        const monthlySavings = monthlyIncome - monthlyExpenses;

        // 3. Chart Data: Monthly Trends (Last 6 Months)
        const monthlyStatsMap = new Map();

        // Initialize last 6 months
        for (let i = 5; i >= 0; i--) {
            const d = subMonths(now, i);
            const monthKey = d.toLocaleString('default', { month: 'short' });
            monthlyStatsMap.set(monthKey, { name: monthKey, income: 0, expense: 0 });
        }

        recentTransactions.forEach(t => {
            const monthKey = t.date.toLocaleString('default', { month: 'short' });
            if (monthlyStatsMap.has(monthKey)) {
                const entry = monthlyStatsMap.get(monthKey);
                if (t.type === 'income') {
                    entry.income += t.amount;
                } else {
                    entry.expense += t.amount;
                }
            }
        });

        const monthlyStats = Array.from(monthlyStatsMap.values());

        // 4. Chart Data: Spending by Category (All time or last month? Let's do All Time for better data view, or maybe last 6 months? Let's do All Time for now)
        // using balanceAgg which has all transactions
        const categoryStatsMap = new Map();

        // We need category in the select for balanceAgg to do this efficiently
        // Let's re-fetch or adjust previous query. Re-fetching all with category is better.
        const allTransactionsFull = await prisma.transaction.findMany({
            where: { userId, type: 'expense' }, // Only expenses for category chart
            select: { amount: true, category: true }
        });

        allTransactionsFull.forEach(t => {
            const cat = t.category || "Uncategorized";
            const current = categoryStatsMap.get(cat) || 0;
            categoryStatsMap.set(cat, current + t.amount);
        });

        const categoryStats = Array.from(categoryStatsMap.entries()).map(([name, value]) => ({
            name,
            value
        })).sort((a, b) => b.value - a.value).slice(0, 6); // Top 6 categories

        return NextResponse.json({
            totalBalance,
            monthlyIncome,
            monthlyExpenses,
            monthlySavings,
            monthlyStats,
            categoryStats
        });

    } catch (error) {
        console.error("Error fetching stats:", error);
        return NextResponse.json({ error: "Failed to fetch statistics" }, { status: 500 });
    }
}
