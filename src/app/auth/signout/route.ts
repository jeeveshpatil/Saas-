import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { isSameOrigin } from "@/lib/same-origin";

export async function POST(request: Request) {
  // Prevents other sites from silently logging users out.
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/", publicEnv.siteUrl()), 303);
}
