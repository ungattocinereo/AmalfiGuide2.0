import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

// Every matched request runs a function, so match only what needs one:
// addresses without a language (/, /places) and /en/..., which redirects.
// /it, /es, /fr, /de and /ru are static pages that need no rewriting.
export const config = {
  matcher: "/((?!api|trpc|_next|_vercel|(?:it|es|fr|de|ru)(?:/|$)|.*\\..*).*)",
};
