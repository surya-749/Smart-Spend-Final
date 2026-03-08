import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
    function middleware(req) {
        // If authenticated and hitting /login or /register, redirect to dashboard
        const { pathname } = req.nextUrl;
        if (
            req.nextauth.token &&
            (pathname === "/login" || pathname === "/register")
        ) {
            return NextResponse.redirect(new URL("/dashboard", req.url));
        }
        return NextResponse.next();
    },
    {
        callbacks: {
            // Only apply auth requirement to protected routes
            authorized: ({ token, req }) => {
                const { pathname } = req.nextUrl;
                // Public routes — always allowed
                if (
                    pathname.startsWith("/login") ||
                    pathname.startsWith("/register") ||
                    pathname.startsWith("/api/auth")
                ) {
                    return true;
                }
                // Everything else requires a valid token
                return !!token;
            },
        },
        pages: {
            signIn: "/login",
        },
    }
);

export const config = {
    // Protect all routes except static files and Next internals
    matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
