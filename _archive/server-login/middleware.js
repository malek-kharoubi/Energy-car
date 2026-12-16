/* Vercel Routing Middleware — same /admin login as Cloudflare (shared code in functions/_middleware.js).
   Set ADMIN_USER and ADMIN_PASS in Vercel → Project → Settings → Environment Variables. */
import { onRequest } from "./functions/_middleware.js";

export const config = { matcher: ["/admin", "/admin.html", "/admin.php", "/admin/:path*", "/assets/js/admin.js"] };

export default function middleware(request) {
  return onRequest({ request, env: process.env, next: () => undefined });
}
