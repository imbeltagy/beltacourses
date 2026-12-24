import proxy from "@repo/frontend/i18n/proxy";

export default proxy;

// Everything except API/internal routes and files with an extension (assets).
export const config = { matcher: "/((?!api|_next|_vercel|.*\\..*).*)" };
