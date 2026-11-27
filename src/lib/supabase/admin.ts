import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env-server";
import type { Database } from "@/lib/database.types";

/**
 * Service-role client: bypasses RLS. Use only in trusted server code
 * (route handlers, webhooks) after you have authorised the request yourself.
 */
export function createAdminClient() {
  return createClient<Database>(
    publicEnv.supabaseUrl(),
    serverEnv.supabaseSecretKey(),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
