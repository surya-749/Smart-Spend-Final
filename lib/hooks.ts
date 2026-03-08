"use client";

import { useState, useEffect, useCallback } from "react";
import { startOfMonth, format } from "date-fns";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface Transaction {
    id: string;
    amount: number;
    type: "income" | "expense";
    category: string;
    description?: string | null;
    date: string;
    userId: string;
}

// ============ TRANSACTIONS HOOK ============
export function useTransactions() {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/transactions");
            if (res.ok) {
                const data = await res.json();
                setTransactions(data.transactions ?? []);
            }
        } catch {
            // silently fail
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { refresh(); }, [refresh]);

    const addTransaction = useCallback(async (data: {
        amount: number;
        type: "income" | "expense";
        category: string;
        description?: string;
        date: string;
    }) => {
        const res = await fetch("/api/transactions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
        });
        if (res.ok) await refresh();
        return res.ok;
    }, [refresh]);

    const deleteTransaction = useCallback(async (id: string) => {
        const res = await fetch(`/api/transactions?id=${id}`, { method: "DELETE" });
        if (res.ok) await refresh();
        return res.ok;
    }, [refresh]);

    return { transactions, loading, addTransaction, deleteTransaction, refresh };
}

// ============ STATS HOOK (computed from API transactions) ============
export function useStats() {
    const [stats, setStats] = useState({
        totalBalance: 0,
        monthlyIncome: 0,
        monthlyExpenses: 0,
        monthlySavings: 0,
        monthlyStats: [] as { name: string; income: number; expense: number }[],
        categoryStats: [] as { name: string; value: number }[],
    });
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/transactions");
            if (!res.ok) return;
            const { transactions } = await res.json() as { transactions: Transaction[] };

            const now = new Date();
            const monthStart = startOfMonth(now);

            // All-time balance
            const totalBalance = transactions.reduce(
                (acc, t) => t.type === "income" ? acc + t.amount : acc - t.amount, 0
            );

            // This month's transactions
            const thisMonth = transactions.filter(
                (t) => new Date(t.date) >= monthStart
            );

            const monthlyIncome = thisMonth
                .filter((t) => t.type === "income")
                .reduce((acc, t) => acc + t.amount, 0);

            const monthlyExpenses = thisMonth
                .filter((t) => t.type === "expense")
                .reduce((acc, t) => acc + t.amount, 0);

            const monthlySavings = monthlyIncome - monthlyExpenses;

            // Monthly chart — last 6 months
            const monthlyStats: { name: string; income: number; expense: number }[] = [];
            for (let i = 5; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const name = format(d, "MMM");
                const start = new Date(d.getFullYear(), d.getMonth(), 1);
                const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
                const slice = transactions.filter((t) => {
                    const td = new Date(t.date);
                    return td >= start && td < end;
                });
                monthlyStats.push({
                    name,
                    income: slice.filter((t) => t.type === "income").reduce((a, t) => a + t.amount, 0),
                    expense: slice.filter((t) => t.type === "expense").reduce((a, t) => a + t.amount, 0),
                });
            }

            // Category breakdown (this month, expenses only)
            const catMap: Record<string, number> = {};
            thisMonth.filter((t) => t.type === "expense").forEach((t) => {
                catMap[t.category] = (catMap[t.category] || 0) + t.amount;
            });
            const categoryStats = Object.entries(catMap)
                .sort(([, a], [, b]) => b - a)
                .map(([name, value]) => ({ name, value }));

            setStats({ totalBalance, monthlyIncome, monthlyExpenses, monthlySavings, monthlyStats, categoryStats });
        } catch {
            // silently fail
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { refresh(); }, [refresh]);

    return { stats, loading, refresh };
}

// ============ WISHLIST HOOK (still uses API) ============
export interface WishlistItem {
    id: string;
    amount: number;
    category: string;
    description?: string | null;
    status: string;
    coolDownHours: number;
    createdAt: string;
}

export function useWishlist() {
    const [items, setItems] = useState<WishlistItem[]>([]);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/wishlist");
            if (res.ok) {
                const data = await res.json();
                setItems(data.items ?? []);
            }
        } catch { } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { refresh(); }, [refresh]);

    const addWishlistItem = useCallback(async (data: {
        amount: number;
        category: string;
        description?: string;
        coolDownHours?: number;
    }) => {
        const res = await fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
        });
        if (res.ok) await refresh();
        return res.ok;
    }, [refresh]);

    const deleteWishlistItem = useCallback(async (id: string) => {
        const res = await fetch(`/api/wishlist?id=${id}`, { method: "DELETE" });
        if (res.ok) await refresh();
        return res.ok;
    }, [refresh]);

    const convertToTransaction = useCallback(async (id: string) => {
        const res = await fetch(`/api/wishlist/${id}/convert`, { method: "POST" });
        if (res.ok) await refresh();
        return res.ok;
    }, [refresh]);

    return { items, loading, addWishlistItem, deleteWishlistItem, convertToTransaction, refresh };
}

// ============ CLEAR DATA (kept for settings page) ============
export function useClearData() {
    const clearData = useCallback(async () => {
        await fetch("/api/transactions/clear", { method: "DELETE" });
    }, []);
    return { clearData };
}
