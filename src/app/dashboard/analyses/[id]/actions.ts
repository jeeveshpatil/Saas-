"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUser } from "@/lib/supabase/server";

// Server Actions are public HTTP endpoints: authenticate and validate input explicitly,
// even though RLS would also block deleting someone else's row.
export async function deleteAnalysis(id: string) {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return;

  const { supabase, user } = await getUser();
  if (!user) redirect("/login");

  await supabase.from("analyses").delete().eq("id", parsedId.data).eq("user_id", user.id);
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/history");
}
