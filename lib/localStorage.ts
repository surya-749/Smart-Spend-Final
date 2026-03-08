// localStorage utility functions for managing app data

export interface Transaction {
    id: string;
    amount: number;
    type: "income" | "expense";
    category: string;
    description?: string;
    date: string;
    createdAt: string;
    updatedAt: string;
}

export interface WishlistItem {
    id: string;
    amount: number;
    category: string;
    description: string | null;
    status: "PENDING" | "CONVERTED";
    coolDownHours: number;
    createdAt: string;
    updatedAt: string;
}

const TRANSACTIONS_KEY = "smsp_transactions";
const WISHLIST_KEY = "smsp_wishlist";

// Generate a simple UUID
function generateId(): string {
    return crypto.randomUUID ? crypto.randomUUID() : 
        'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
}

// ============ TRANSACTIONS ============

export function getTransactions(): Transaction[] {
    if (typeof window === "undefined") return [];
    const data = localStorage.getItem(TRANSACTIONS_KEY);
    if (!data) return [];
    try {
        return JSON.parse(data);
    } catch {
        return [];
    }
}

export function saveTransactions(transactions: Transaction[]): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
}

export function addTransaction(data: {
    amount: number;
    type: "income" | "expense";
    category: string;
    description?: string;
    date: string;
}): Transaction {
    const transactions = getTransactions();
    const now = new Date().toISOString();
    const newTransaction: Transaction = {
        id: generateId(),
        ...data,
        createdAt: now,
        updatedAt: now,
    };
    transactions.unshift(newTransaction);
    saveTransactions(transactions);
    return newTransaction;
}

export function deleteTransaction(id: string): boolean {
    const transactions = getTransactions();
    const index = transactions.findIndex(t => t.id === id);
    if (index === -1) return false;
    transactions.splice(index, 1);
    saveTransactions(transactions);
    return true;
}

export function updateTransaction(id: string, data: Partial<Transaction>): Transaction | null {
    const transactions = getTransactions();
    const index = transactions.findIndex(t => t.id === id);
    if (index === -1) return null;
    transactions[index] = {
        ...transactions[index],
        ...data,
        updatedAt: new Date().toISOString(),
    };
    saveTransactions(transactions);
    return transactions[index];
}

export function clearAllTransactions(): void {
    saveTransactions([]);
}

// ============ WISHLIST ============

export function getWishlist(): WishlistItem[] {
    if (typeof window === "undefined") return [];
    const data = localStorage.getItem(WISHLIST_KEY);
    if (!data) return [];
    try {
        return JSON.parse(data);
    } catch {
        return [];
    }
}

export function saveWishlist(wishlist: WishlistItem[]): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
}

export function getPendingWishlist(): WishlistItem[] {
    return getWishlist().filter(item => item.status === "PENDING");
}

export function addWishlistItem(data: {
    amount: number;
    category: string;
    description?: string;
    coolDownHours?: number;
}): WishlistItem {
    const wishlist = getWishlist();
    const now = new Date().toISOString();
    const newItem: WishlistItem = {
        id: generateId(),
        amount: data.amount,
        category: data.category,
        description: data.description ?? null,
        status: "PENDING",
        coolDownHours: data.coolDownHours ?? 24,
        createdAt: now,
        updatedAt: now,
    };
    wishlist.unshift(newItem);
    saveWishlist(wishlist);
    return newItem;
}

export function deleteWishlistItem(id: string): boolean {
    const wishlist = getWishlist();
    const index = wishlist.findIndex(item => item.id === id);
    if (index === -1) return false;
    wishlist.splice(index, 1);
    saveWishlist(wishlist);
    return true;
}

export function convertWishlistToTransaction(id: string): Transaction | null {
    const wishlist = getWishlist();
    const index = wishlist.findIndex(item => item.id === id && item.status === "PENDING");
    if (index === -1) return null;

    const item = wishlist[index];
    
    // Mark as converted
    wishlist[index] = {
        ...item,
        status: "CONVERTED",
        updatedAt: new Date().toISOString(),
    };
    saveWishlist(wishlist);

    // Create a transaction
    const transaction = addTransaction({
        amount: item.amount,
        type: "expense",
        category: item.category,
        description: item.description || `Converted from Wishlist`,
        date: new Date().toISOString(),
    });

    return transaction;
}

// ============ STATS CALCULATIONS ============

import { startOfMonth, endOfMonth, subMonths } from "date-fns";

export function calculateStats() {
    const transactions = getTransactions();
    const now = new Date();
    const startOfCurrentMonth = startOfMonth(now);
    const endOfCurrentMonth = endOfMonth(now);

    // Total Balance (all time)
    const totalBalance = transactions.reduce((acc, t) => {
        return t.type === 'income' ? acc + t.amount : acc - t.amount;
    }, 0);

    // Filter current month transactions
    const currentMonthTransactions = transactions.filter(t => {
        const date = new Date(t.date);
        return date >= startOfCurrentMonth && date <= endOfCurrentMonth;
    });

    const monthlyIncome = currentMonthTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

    const monthlyExpenses = currentMonthTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    const monthlySavings = monthlyIncome - monthlyExpenses;

    // Monthly Trends (Last 6 Months)
    const monthlyStatsMap = new Map<string, { name: string; income: number; expense: number }>();
    
    for (let i = 5; i >= 0; i--) {
        const d = subMonths(now, i);
        const monthKey = d.toLocaleString('default', { month: 'short' });
        monthlyStatsMap.set(monthKey, { name: monthKey, income: 0, expense: 0 });
    }

    const sixMonthsAgo = startOfMonth(subMonths(now, 5));
    transactions
        .filter(t => new Date(t.date) >= sixMonthsAgo)
        .forEach(t => {
            const monthKey = new Date(t.date).toLocaleString('default', { month: 'short' });
            if (monthlyStatsMap.has(monthKey)) {
                const entry = monthlyStatsMap.get(monthKey)!;
                if (t.type === 'income') {
                    entry.income += t.amount;
                } else {
                    entry.expense += t.amount;
                }
            }
        });

    const monthlyStats = Array.from(monthlyStatsMap.values());

    // Category Stats (all expense transactions)
    const categoryStatsMap = new Map<string, number>();
    transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
            const cat = t.category || "Uncategorized";
            const current = categoryStatsMap.get(cat) || 0;
            categoryStatsMap.set(cat, current + t.amount);
        });

    const categoryStats = Array.from(categoryStatsMap.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 6);

    return {
        totalBalance,
        monthlyIncome,
        monthlyExpenses,
        monthlySavings,
        monthlyStats,
        categoryStats,
    };
}

// ============ CLEAR ALL DATA ============

export function clearAllData(): void {
    clearAllTransactions();
    saveWishlist([]);
}
