import { NextResponse } from "next/server";
import { SHUTTLE } from "@/data/guide-meta";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TIMEOUT_MS = 8000;
/** The CDN keeps one answer for half an hour, so the shuttle sites are not hit on every visit. */
const CACHE = "public, s-maxage=1800, stale-while-revalidate=3600";

async function responds(url: string): Promise<boolean> {
    try {
        const res = await fetch(url, {
            redirect: "follow",
            cache: "no-store",
            signal: AbortSignal.timeout(TIMEOUT_MS),
            headers: { "user-agent": "AmalfiDayGuide/1.0 (+https://guide.amalfi.day)" },
        });
        return res.ok;
    } catch {
        return false;
    }
}

/**
 * Do the airport shuttle's booking site and the operator's page respond?
 * This checks that the sites are up, not that the shuttle runs on a given day.
 */
export async function GET() {
    const [book, info] = await Promise.all([responds(SHUTTLE.book), responds(SHUTTLE.info)]);
    return NextResponse.json({ checkedAt: new Date().toISOString(), book, info }, { headers: { "Cache-Control": CACHE } });
}
