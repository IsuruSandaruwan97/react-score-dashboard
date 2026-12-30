import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { getCurrentEventName } from "@/lib/public-event";
import type { StreamConfig } from "@/types";
import { ScoreboardClient } from "./ScoreboardClient";

export async function generateMetadata(): Promise<Metadata> {
  const db = getDb();
  const { data } = await db
    .from("site_config")
    .select("site_name")
    .limit(1)
    .single();
  const siteName = data?.site_name ?? "BLOCKBOARD";
  return {
    title: `Scoreboard - ${siteName}`,
    description: `Public event scoreboard state for ${siteName}`,
  };
}

export default async function ScoreboardPage() {
  const db = getDb();
  const { data } = await db
    .from("site_config")
    .select(
      "scoreboard_theme, scoreboard_mode, scoreboard_start_iso, scoreboard_streams, scoreboard_created_at_ms",
    )
    .limit(1)
    .single();

  return (
    <ScoreboardClient
      eventName={await getCurrentEventName()}
      initialTheme={data?.scoreboard_theme ?? "default"}
      initialMode={data?.scoreboard_mode ?? "auto"}
      initialStartISO={data?.scoreboard_start_iso ?? ""}
      initialStreams={(data?.scoreboard_streams ?? []) as StreamConfig[]}
      initialCreatedAtMs={data?.scoreboard_created_at_ms ?? 0}
    />
  );
}
