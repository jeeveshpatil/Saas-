"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function deleteAnalysis(id: string) {
  const supabase = await createClient();
  // RLS restricts the delete to the owner's rows.
  await supabase.from("analyses").delete().eq("id", id);
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/history");
}
