import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { WinnersClient } from "./WinnersClient";
import type { WinnerTheme } from "./WinnersClient";

export async function generateMetadata(): Promise<Metadata> {
  const db = getDb();
  const { data } = await db
    .from("site_config")
    .select("site_name")
    .limit(1)
    .single();
  const siteName = data?.site_name ?? "BLOCKBOARD";
  return {
    title: `Winners - ${siteName}`,
    description: `Final standings winners announcement for ${siteName}`,
  };
}

export default async function WinnersPage() {
  const db = getDb();

  const { data: siteConfig } = await db
    .from("site_config")
    .select(
      "winners_event_id, winners_round_id, winners_count, winners_confetti, winners_show_points, scoreboard_theme, site_name  ",
    )
    .limit(1)
    .single();

  let winners: { id: string; name: string; total: number }[] = [];
  let eventName = "";

  if (siteConfig?.winners_event_id) {
    const useRound = Boolean(siteConfig.winners_round_id);

    const [leaderboardResult, eventResult] = await Promise.all([
      useRound
        ? db.rpc("get_round_leaderboard", {
            p_round_id: siteConfig.winners_round_id,
            p_limit: 100,
          })
        : db.rpc("get_event_leaderboard", {
            p_event_id: siteConfig.winners_event_id,
            p_limit: 100,
          }),
      db
        .from("events")
        .select("name")
        .eq("id", siteConfig.winners_event_id)
        .single(),
    ]);

    if (leaderboardResult.data) {
      winners = (
        leaderboardResult.data as {
          player_id: string;
          ign: string;
          total_score: number;
          rank: number;
        }[]
      )
        .filter((entry) => entry.total_score > 0)
        .map((entry) => ({
          id: entry.player_id,
          name: entry.ign,
          total: entry.total_score,
        }));
    }

    if (eventResult.data) {
      eventName = eventResult.data.name;
    }
  }

  return (
    <WinnersClient
      initialWinners={winners}
      initialTheme={(siteConfig?.scoreboard_theme ?? "default") as WinnerTheme}
      initialCount={siteConfig?.winners_count ?? 10}
      initialConfetti={siteConfig?.winners_confetti ?? true}
      initialShowPoints={siteConfig?.winners_show_points ?? true}
      siteName={siteConfig?.site_name ?? ""}
      eventName={eventName}
    />
  );
}
