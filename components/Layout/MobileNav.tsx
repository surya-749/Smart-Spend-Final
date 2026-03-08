"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
    LayoutDashboard,
    PenLine,
    BarChart3,
    Lightbulb,
    Snowflake,
    BluetoothSearching,
} from "lucide-react";

const mobileRoutes = [
    { label: "Home", icon: LayoutDashboard, href: "/dashboard" },
    { label: "Log", icon: PenLine, href: "/log" },
    { label: "Stats", icon: BarChart3, href: "/stats" },
    { label: "Wallet", icon: BluetoothSearching, href: "/wallet" },
    { label: "Advice", icon: Lightbulb, href: "/advice" },
    { label: "Wishlist", icon: Snowflake, href: "/wishlist" },
];

export function MobileNav() {
    const pathname = usePathname();

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-background/95 backdrop-blur border-t border-border">
            <div className="flex items-stretch justify-around h-16">
                {mobileRoutes.map((route) => {
                    const active = pathname === route.href;
                    return (
                        <Link
                            key={route.href}
                            href={route.href}
                            className={cn(
                                "flex flex-col items-center justify-center gap-0.5 flex-1 pt-1 pb-2 text-[10px] font-medium transition-colors",
                                active
                                    ? "text-indigo-600 dark:text-indigo-400"
                                    : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <route.icon className={cn(
                                "h-5 w-5 transition-transform",
                                active && "scale-110"
                            )} />
                            <span>{route.label}</span>
                            {active && (
                                <span className="absolute bottom-0 mb-1 h-0.5 w-8 rounded-full bg-indigo-500" />
                            )}
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
