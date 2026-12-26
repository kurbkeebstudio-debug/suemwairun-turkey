import FarmCatalog from "@/components/FarmCatalog";
import { getPublicSupabase } from "@/lib/supabase";
import { Bird, FALLBACK_BIRDS } from "@/lib/types";

export const dynamic = "force-dynamic";

async function loadBirds(): Promise<Bird[]> {
  const sb = getPublicSupabase();
  if (!sb) return FALLBACK_BIRDS;
  const { data, error } = await sb
    .from("birds")
    .select("*")
    .eq("is_active", true)
    .order("sort", { ascending: true })
    .order("id", { ascending: false });

  if (error || !data || data.length === 0) return FALLBACK_BIRDS;
  return data as Bird[];
}

export default async function Page() {
  const birds = await loadBirds();
  const lineUrl =
    process.env.NEXT_PUBLIC_LINE_URL ||
    process.env.NEXT_LINE_URL ||
    "https://line.me/R/ti/p/@suemwairun-turkey";

  return <FarmCatalog initialBirds={birds} lineUrl={lineUrl} />;
}
