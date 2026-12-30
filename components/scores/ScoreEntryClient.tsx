"use client";

import { useState, useEffect, useCallback, useRef, Fragment } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { getInitials, getAvatarColor } from "@/lib/utils";
import { useRealtimeScores } from "@/hooks/useRealtimeScores";
import { usePresence } from "@/hooks/usePresence";
import type { LeaderboardEntry, ScorePresenceCursor } from "@/types";

interface Criterion {
  id: string;
  name: string;
  max_score: number | null;
  order_index: number;
}
interface Round {
  id: string;
  name: string;
  order_index: number;
  is_enabled: boolean;
  scoring_criteria: Criterion[];
}
interface EventData {
  id: string;
  name: string;
  banner_color: string;
  is_enabled: boolean;
  rounds: Round[];
  rounds_connected: boolean;
  connected_rounds_advance_count: number | null;
}
interface AdminInfo {
  id: string;
  role: string;
  name: string;
}
interface PlayerRow {
  id: string;
  field_values: Record<string, string | number>;
  created_at: string;
}
interface Judge {
  id: string;
  name: string;
}

const PAGE_SIZE = 15;

export function ScoreEntryClient({
  event,
  admin,
  cursorTrackingEnabled,
  primaryField,
  visibleFields = [],
  defaultSort,
  judges,
}: {
  event: EventData;
  admin: AdminInfo;
  cursorTrackingEnabled: boolean;
  primaryField: string | null;
  visibleFields?: { field_name: string; is_primary: boolean }[];
  defaultSort?: { fieldName: string; direction: "asc" | "desc" } | null;
  judges: Judge[];
}) {
  const { toast } = useToast();
  const rounds = event.rounds.sort((a, b) => a.order_index - b.order_index);
  const firstEnabledRound = rounds.find((r) => r.is_enabled);

  const [activeRoundId, setActiveRoundId] = useState<string>(
    firstEnabledRound?.id ?? rounds[0]?.id ?? "",
  );
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState<string>(() =>
    defaultSort
      ? `field:${defaultSort.fieldName}:${defaultSort.direction}`
      : "default",
  );
  const [loading, setLoading] = useState(true);
  const [advancingPlayerIds, setAdvancingPlayerIds] = useState<Set<string>>(
    new Set(),
  );
  const [advancingLoaded, setAdvancingLoaded] = useState(
    !event.rounds_connected,
  );
  const [savingState, setSavingState] = useState<"saved" | "saving">("saved");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [editingCell, setEditingCell] = useState<{
    playerId: string;
    criterionId: string;
  } | null>(null);
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Judge scoring modal
  const [judgeModal, setJudgeModal] = useState<{
    playerId: string;
    criterionId: string;
    playerLabel: string;
    criterionName: string;
    maxScore: number | null;
  } | null>(null);
  const [judgeInputs, setJudgeInputs] = useState<Record<string, string>>({});
  const [judgeScoresLoading, setJudgeScoresLoading] = useState(false);
  const [judgeSaving, setJudgeSaving] = useState(false);

  const activeRound = rounds.find((r) => r.id === activeRoundId);
  const criteria =
    activeRound?.scoring_criteria.sort(
      (a, b) => a.order_index - b.order_index,
    ) ?? [];

  // Stable ref so onScoreUpdate never causes channel reconnects
  const fetchLeaderboardRef = useRef<() => void>(() => {});
  const onRemoteScoreUpdate = useCallback(() => {
    fetchLeaderboardRef.current();
  }, []);

  const { scores, updateScore, broadcastUpdate, flashingCells, isConnected } =
    useRealtimeScores({
      eventId: event.id,
      roundId: activeRoundId,
      criterionIds: criteria.map((c) => c.id),
      onScoreUpdate: onRemoteScoreUpdate,
    });

  const {
    lockedCells,
    setEditing,
    clearEditing,
    remoteCursors,
    updateCursor,
    clearCursor,
  } = usePresence({
    eventId: event.id,
    roundId: activeRoundId,
    criterionIds: criteria.map((c) => c.id),
    currentAdmin: { id: admin.id, name: admin.name },
    cursorTrackingEnabled,
  });

  // Debounce search input
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const fetchPlayers = useCallback(async () => {
    setLoading(true);
    try {
      const currentRound = rounds.find((r) => r.id === activeRoundId);
      const isNonFirstRound =
        event.rounds_connected && (currentRound?.order_index ?? 0) > 0;

      const q = new URLSearchParams({
        // In connected mode round 2+, fetch all players so we can filter to advancing ones
        page: isNonFirstRound ? "1" : String(page),
        pageSize: isNonFirstRound ? "1000" : String(PAGE_SIZE),
        eventId: event.id,
      });
      if (debouncedSearch) q.set("search", debouncedSearch);
      const res = await fetch(`/api/players?${q.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to load participants");
      setPlayers((json.players ?? []) as PlayerRow[]);
      setTotal((json.total ?? 0) as number);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Failed to load participants",
        "error",
      );
      setPlayers([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [
    event.id,
    event.rounds_connected,
    activeRoundId,
    page,
    debouncedSearch,
    toast,
  ]);

  useEffect(() => {
    fetchPlayers();
  }, [fetchPlayers]);

  // When switching rounds, abort any in-progress edit so the lock is released
  const prevRoundRef = useRef(activeRoundId);
  useEffect(() => {
    if (prevRoundRef.current === activeRoundId) return;
    prevRoundRef.current = activeRoundId;
    setPage(1);
    setEditingCell(null);
    clearEditing();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoundId]);

  // Fetch which players advanced from the previous round (connected rounds only)
  useEffect(() => {
    if (!event.rounds_connected || !event.connected_rounds_advance_count) {
      setAdvancingPlayerIds(new Set());
      setAdvancingLoaded(true);
      return;
    }
    const prevRound = rounds.find(
      (r) => r.order_index === (activeRound?.order_index ?? 0) - 1,
    );
    if (!prevRound) {
      // First round — no previous round, no elimination
      setAdvancingPlayerIds(new Set());
      setAdvancingLoaded(true);
      return;
    }
    setAdvancingLoaded(false);
    fetch(
      `/api/events/${event.id}/advancing-players?fromRoundId=${prevRound.id}`,
      { cache: "no-store" },
    )
      .then((r) => r.json())
      .then((json) => {
        setAdvancingPlayerIds(
          new Set<string>(
            (json.advancing ?? []).map(
              (a: { player_id: string }) => a.player_id,
            ),
          ),
        );
      })
      .catch(() => setAdvancingPlayerIds(new Set()))
      .finally(() => setAdvancingLoaded(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id, event.rounds_connected, activeRoundId]);

  const fetchLeaderboard = useCallback(async () => {
    const res = await fetch(`/api/leaderboard?eventId=${event.id}`, {
      cache: "no-store",
    });
    if (!res.ok) return;
    const json = await res.json();
    setLeaderboard(json.leaderboard ?? []);
  }, [event.id]);

  // Keep the ref current so onRemoteScoreUpdate always calls the latest version
  fetchLeaderboardRef.current = fetchLeaderboard;

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  // Previous round totals per round (connected rounds only)
  // { roundId: { playerId: totalScore } }
  const [prevTotals, setPrevTotals] = useState<
    Record<string, Record<string, number>>
  >({});

  const fetchPrevTotals = useCallback(async () => {
    const currentRound = rounds.find((r) => r.id === activeRoundId);
    const isNonFirst =
      event.rounds_connected && (currentRound?.order_index ?? 0) > 0;
    if (!isNonFirst) {
      setPrevTotals({});
      return;
    }

    const prevRounds = rounds.filter(
      (r) => r.order_index < (currentRound?.order_index ?? 0),
    );
    if (prevRounds.length === 0) {
      setPrevTotals({});
      return;
    }

    try {
      const results = await Promise.all(
        prevRounds.map((r) =>
          fetch(`/api/scores?roundId=${r.id}`, { cache: "no-store" }).then(
            (res) => res.json(),
          ),
        ),
      );
      const byRound: Record<string, Record<string, number>> = {};
      for (let i = 0; i < prevRounds.length; i++) {
        const roundId = prevRounds[i].id;
        const perPlayer: Record<string, number> = {};
        for (const [key, score] of Object.entries(results[i].scores ?? {})) {
          const playerId = key.split(":")[0];
          perPlayer[playerId] = (perPlayer[playerId] ?? 0) + (score as number);
        }
        byRound[roundId] = perPlayer;
      }
      setPrevTotals(byRound);
    } catch {
      setPrevTotals({});
    }
  }, [activeRoundId, event.rounds_connected, rounds]);

  useEffect(() => {
    fetchPrevTotals();
  }, [fetchPrevTotals]);

  function startEdit(
    playerId: string,
    criterionId: string,
    currentScore: number | null,
  ) {
    const cellKey = `${playerId}:${criterionId}`;
    if (lockedCells[cellKey]) return;
    setEditingCell({ playerId, criterionId });
    setInputValue(currentScore != null ? String(currentScore) : "");
    setEditing(playerId, criterionId);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  async function commitEdit(playerId: string, criterionId: string) {
    const num = parseInt(inputValue);
    const maxScore =
      criteria.find((c) => c.id === criterionId)?.max_score ?? null;
    const score = isNaN(num)
      ? null
      : Math.max(0, maxScore !== null ? Math.min(maxScore, num) : num);

    setEditingCell(null);
    clearEditing();

    if (score === null && inputValue.trim() !== "") return;

    setSavingState("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);

    const scoreValue = score ?? 0;
    try {
      await updateScore(playerId, criterionId, scoreValue, admin.id);
    } catch (err) {
      // The cell keeps its previous value.
      toast(err instanceof Error ? err.message : "Failed to save score", "error");
      setSavingState("saved");
      return;
    }

    const player = players.find((p) => p.id === playerId);
    const playerLabel = player
      ? resolvePlayerLabel(player.field_values, primaryField)
      : playerId;
    const criterionLabel =
      criteria.find((c) => c.id === criterionId)?.name ?? criterionId;

    await fetch("/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE",
        targetType: "score",
        details: `Updated score for participant ${playerLabel}, criterion ${criterionLabel}: ${scoreValue}`,
      }),
    });

    saveTimer.current = setTimeout(() => {
      setSavingState("saved");
      fetchLeaderboard();
    }, 800);
  }

  function handleKeyDown(
    e: React.KeyboardEvent,
    playerId: string,
    criterionId: string,
  ) {
    if (e.key === "Enter") commitEdit(playerId, criterionId);
    if (e.key === "Escape") {
      setEditingCell(null);
      clearEditing();
    }
  }

  async function openJudgeModal(
    playerId: string,
    criterion: Criterion,
    playerLabel: string,
  ) {
    const cellKey = `${playerId}:${criterion.id}`;
    if (lockedCells[cellKey]) return;
    setJudgeModal({
      playerId,
      criterionId: criterion.id,
      playerLabel,
      criterionName: criterion.name,
      maxScore: criterion.max_score,
    });
    setEditing(playerId, criterion.id);
    setJudgeScoresLoading(true);
    setJudgeInputs({});
    try {
      const res = await fetch(
        `/api/judge-scores?playerId=${playerId}&criterionId=${criterion.id}`,
        { cache: "no-store" },
      );
      const json = await res.json();
      const map: Record<string, string> = {};
      for (const js of (json.judgeScores ?? []) as {
        judge_id: string;
        score: number | null;
      }[]) {
        map[js.judge_id] = js.score !== null ? String(js.score) : "";
      }
      setJudgeInputs(map);
    } catch {
      /* ignore, user can re-enter */
    } finally {
      setJudgeScoresLoading(false);
    }
  }

  function closeJudgeModal() {
    setJudgeModal(null);
    setJudgeInputs({});
    clearEditing();
  }

  async function saveJudgeScores() {
    if (!judgeModal) return;
    setJudgeSaving(true);
    try {
      const payload = judges.map((j) => ({
        judgeId: j.id,
        score:
          judgeInputs[j.id] !== undefined && judgeInputs[j.id] !== ""
            ? Math.max(0, parseInt(judgeInputs[j.id]))
            : null,
      }));
      const res = await fetch("/api/judge-scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: judgeModal.playerId,
          criterionId: judgeModal.criterionId,
          judgeScores: payload,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to save scores");

      // Update local state and broadcast to other admins immediately
      broadcastUpdate(
        judgeModal.playerId,
        judgeModal.criterionId,
        json.aggregateScore ?? 0,
      );

      const player = players.find((p) => p.id === judgeModal.playerId);
      const playerLabel = player
        ? resolvePlayerLabel(player.field_values, primaryField)
        : judgeModal.playerId;
      await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE",
          targetType: "score",
          details: `Updated judge scores for participant ${playerLabel}, criterion ${judgeModal.criterionName}`,
        }),
      });

      setSavingState("saving");
      saveTimer.current = setTimeout(() => {
        setSavingState("saved");
        fetchLeaderboard();
      }, 800);
      closeJudgeModal();
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Failed to save judge scores",
        "error",
      );
    } finally {
      setJudgeSaving(false);
    }
  }

  // Track cursor across the entire window; broadcast raw viewport coords so
  // RemoteAdminCursors can render them with position:fixed — immune to scroll / layout shifts.
  useEffect(() => {
    const onMove = (e: MouseEvent) => updateCursor(e.clientX, e.clientY);
    const onLeave = () => clearCursor();
    window.addEventListener("mousemove", onMove);
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      clearCursor();
    };
  }, [updateCursor, clearCursor]);

  const isNotFirstRound =
    event.rounds_connected && (activeRound?.order_index ?? 0) > 0;
  const isLastRound =
    event.rounds_connected && activeRound?.order_index === rounds.length - 1;
  const getIsEliminated = (playerId: string) =>
    isNotFirstRound &&
    advancingLoaded &&
    advancingPlayerIds.size > 0 &&
    !advancingPlayerIds.has(playerId);

  // In connected rounds mode, round 2+ only shows advancing players
  const sourcePlayers =
    isNotFirstRound && advancingLoaded && advancingPlayerIds.size > 0
      ? players.filter((p) => advancingPlayerIds.has(p.id))
      : players;

  // Compute displayed players with optional sort
  const displayedPlayers = [...sourcePlayers]
    .map((p) => ({
      ...p,
      total: criteria.reduce((s, c) => s + (scores[`${p.id}:${c.id}`] ?? 0), 0),
    }))
    .sort((a, b) => {
      if (sortBy === "score-desc") return b.total - a.total;
      if (sortBy === "score-asc") return a.total - b.total;
      if (sortBy === "name-asc")
        return resolvePlayerLabel(a.field_values, primaryField).localeCompare(
          resolvePlayerLabel(b.field_values, primaryField),
        );
      if (sortBy === "name-desc")
        return resolvePlayerLabel(b.field_values, primaryField).localeCompare(
          resolvePlayerLabel(a.field_values, primaryField),
        );
      if (sortBy.startsWith("field:")) {
        const parts = sortBy.split(":");
        const fieldName = parts[1];
        const dir = parts[2] as "asc" | "desc";
        const aVal = String(a.field_values[fieldName] ?? "");
        const bVal = String(b.field_values[fieldName] ?? "");
        return dir === "asc"
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      return 0;
    });

  // Per-page ranks for cutoff divider (client-side, based on visible page only)
  const currentPageRanks = (() => {
    if (!event.rounds_connected) return new Map<string, number>();
    const sorted = [...displayedPlayers].sort((a, b) => b.total - a.total);
    const ranks = new Map<string, number>();
    let rank = 1;
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i].total < sorted[i - 1].total) rank = i + 1;
      ranks.set(sorted[i].id, rank);
    }
    return ranks;
  })();

  // Index in displayedPlayers after which to render the "cutoff" divider row
  const cutoffAfterIndex = (() => {
    if (
      !event.rounds_connected ||
      !event.connected_rounds_advance_count ||
      sortBy !== "score-desc"
    )
      return -1;
    const ac = event.connected_rounds_advance_count;
    let last = -1;
    for (let i = 0; i < displayedPlayers.length; i++) {
      const rank = currentPageRanks.get(displayedPlayers[i].id);
      if (rank !== undefined && rank <= ac) last = i;
    }
    return last;
  })();

  return (
    <div className="bb-grid-aside-r" style={{ gap: 18 }}>
      <RemoteAdminCursors cursors={remoteCursors} />
      <div className="col" style={{ gap: 14 }}>
        {/* Header */}
        <div className="row" style={{ gap: 12, alignItems: "center" }}>
          <Link
            href={`/events/${event.id}`}
            style={{
              color: "var(--text-3)",
              display: "flex",
              alignItems: "center",
              gap: 4,
              fontSize: 13,
            }}
          >
            <Icon name="chevL" size={14} /> Back to event
          </Link>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, flex: 1 }}>
            {event.name}
          </h2>
          {event.rounds_connected && (
            <span
              className="badge"
              style={{
                background: "rgba(122,184,230,0.15)",
                color: "var(--sky)",
                gap: 5,
                flexShrink: 0,
              }}
            >
              <Icon name="target" size={11} /> Connected · Top{" "}
              {event.connected_rounds_advance_count} advance
            </span>
          )}
          {judges.length > 0 && (
            <span
              className="badge"
              style={{
                background: "rgba(189,125,240,0.15)",
                color: "var(--purple, #bd7df0)",
                gap: 5,
                flexShrink: 0,
              }}
            >
              <Icon name="players" size={11} /> {judges.length} Judge
              {judges.length !== 1 ? "s" : ""}
            </span>
          )}
          <span
            className={`badge ${savingState === "saved" ? "active" : "gold"}`}
          >
            {savingState === "saved" ? (
              <>
                <Icon name="check" size={11} /> All changes saved
              </>
            ) : (
              <>
                <Icon name="refresh" size={11} /> Saving…
              </>
            )}
          </span>
          {!isConnected && (
            <span className="badge live">
              <span className="pulse" /> Reconnecting…
            </span>
          )}
        </div>

        {/* Round tabs */}
        <div
          className="row"
          style={{
            gap: 6,
            padding: 4,
            background: "var(--surface-soft)",
            borderRadius: 14,
            overflowX: "auto",
            flexShrink: 0,
          }}
        >
          {rounds.map((r, i) => (
            <button
              key={r.id}
              onClick={() => setActiveRoundId(r.id)}
              title={!r.is_enabled ? "View only — round is not enabled" : ""}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 14px",
                borderRadius: 10,
                border: "none",
                cursor: "pointer",
                background:
                  activeRoundId === r.id ? "var(--coral)" : "transparent",
                color:
                  activeRoundId === r.id
                    ? "white"
                    : r.is_enabled
                      ? "var(--text-2)"
                      : "var(--text-mute)",
                fontWeight: 600,
                fontSize: 13,
                whiteSpace: "nowrap",
                opacity: r.is_enabled ? 1 : 0.6,
                fontFamily: "inherit",
              }}
            >
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  background:
                    activeRoundId === r.id
                      ? "rgba(255,255,255,0.2)"
                      : "var(--surface-2)",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 10,
                  fontWeight: 800,
                }}
              >
                {i + 1}
              </span>
              {r.name}
              {!r.is_enabled && <Icon name="lock" size={12} />}
            </button>
          ))}
        </div>

        {/* Score grid */}
        {(() => {
          const isReadOnly = !activeRound?.is_enabled;
          return (
            <>
              {/* Search + sort toolbar */}
              <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
                <div
                  className="input-with-icon"
                  style={{ flex: 1, minWidth: 180 }}
                >
                  <Icon name="search" size={15} />
                  <input
                    className="input"
                    type="text"
                    placeholder="Search participants…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ paddingLeft: 34 }}
                  />
                </div>
                <Select
                  width={200}
                  value={sortBy}
                  onChange={(v) => setSortBy(v)}
                  options={[
                    {
                      value: defaultSort
                        ? `field:${defaultSort.fieldName}:${defaultSort.direction}`
                        : "default",
                      label: "Sort: Default order",
                    },
                    { value: "score-desc", label: "Score: High → Low" },
                    { value: "score-asc", label: "Score: Low → High" },
                    { value: "name-asc", label: "Name: A → Z" },
                    { value: "name-desc", label: "Name: Z → A" },
                  ]}
                />
                {isReadOnly && (
                  <span
                    className="badge"
                    style={{
                      alignSelf: "center",
                      background: "var(--surface-2)",
                      color: "var(--text-3)",
                      gap: 5,
                    }}
                  >
                    <Icon name="lock" size={11} /> View only
                  </span>
                )}
              </div>
              {loading ? (
                <div className="bb-card">
                  <Skeleton height={300} />
                </div>
              ) : players.length === 0 ? (
                <div
                  className="bb-card"
                  style={{ textAlign: "center", padding: 50 }}
                >
                  <Icon
                    name="players"
                    size={28}
                    style={{ color: "var(--text-3)", marginBottom: 12 }}
                  />
                  <h3 style={{ margin: "0 0 6px" }}>
                    {debouncedSearch ? "No results" : "No participants yet"}
                  </h3>
                  <p
                    style={{ margin: 0, color: "var(--text-3)", fontSize: 13 }}
                  >
                    {debouncedSearch
                      ? "Try a different search term."
                      : "Add participants from the event detail page."}
                  </p>
                </div>
              ) : (
                <>
                  <div className="bb-card flush bb-table-scroll">
                    <table
                      className="bb-table"
                      style={{ tableLayout: "fixed", minWidth: 600 }}
                    >
                      {(() => {
                        const prevRounds = isNotFirstRound
                          ? rounds.filter(
                              (r) =>
                                r.order_index < (activeRound?.order_index ?? 0),
                            )
                          : [];
                        return (
                          <colgroup>
                            <col style={{ width: 60 }} />
                            {visibleFields.length > 0
                              ? visibleFields.map((f, fi) => (
                                  <col key={f.field_name} style={{ width: fi === 0 ? 180 : 120 }} />
                                ))
                              : <col style={{ width: 160 }} />}
                            {prevRounds.map((r) => (
                              <col key={r.id} style={{ width: 90 }} />
                            ))}
                            {criteria.map((c) => (
                              <col key={c.id} />
                            ))}
                            <col style={{ width: 80 }} />
                          </colgroup>
                        );
                      })()}
                      <thead>
                        {(() => {
                          const prevRounds = isNotFirstRound
                            ? rounds.filter(
                                (r) =>
                                  r.order_index <
                                  (activeRound?.order_index ?? 0),
                              )
                            : [];
                          return (
                            <tr>
                              <th>{sortBy === "score-desc" ? "Rank" : "#"}</th>
                              {visibleFields.length > 0
                                ? visibleFields.map((f) => (
                                    <th key={f.field_name}>{f.field_name}</th>
                                  ))
                                : <th>Participant</th>}
                              {prevRounds.map((r) => (
                                <th
                                  key={r.id}
                                  style={{
                                    textAlign: "center",
                                    color: "var(--sky)",
                                    fontSize: 11,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {r.name}
                                </th>
                              ))}
                              {criteria.map((c) => (
                                <th key={c.id} style={{ textAlign: "center" }}>
                                  {c.name}
                                  <br />
                                  <span
                                    style={{
                                      fontSize: 9,
                                      color: "var(--text-mute)",
                                      fontWeight: 400,
                                    }}
                                  >
                                    / {c.max_score ?? "∞"}
                                  </span>
                                </th>
                              ))}
                              <th
                                style={{
                                  textAlign: "center",
                                  color: "var(--coral)",
                                }}
                              >
                                Total
                              </th>
                            </tr>
                          );
                        })()}
                      </thead>
                      <tbody>
                        {displayedPlayers.map((p, i) => {
                          const prevRounds = isNotFirstRound
                            ? rounds.filter(
                                (r) =>
                                  r.order_index <
                                  (activeRound?.order_index ?? 0),
                              )
                            : [];
                          const showMedal = sortBy === "score-desc";
                          const playerEliminated = getIsEliminated(p.id);
                          const cellReadOnly = isReadOnly || playerEliminated;
                          return (
                            <Fragment key={p.id}>
                              <tr
                                style={{
                                  opacity: playerEliminated ? 0.38 : 1,
                                  transition: "opacity 0.2s",
                                }}
                              >
                                <td>
                                  <div
                                    style={{
                                      width: 28,
                                      height: 28,
                                      borderRadius: 8,
                                      display: "grid",
                                      placeItems: "center",
                                      fontSize: 12,
                                      fontWeight: 800,
                                      margin: "0 auto",
                                      background:
                                        showMedal && i === 0
                                          ? "linear-gradient(135deg,#f5b945,#c98a1c)"
                                          : showMedal && i === 1
                                            ? "linear-gradient(135deg,#c8c8c8,#999)"
                                            : showMedal && i === 2
                                              ? "linear-gradient(135deg,#cd7f32,#8b5a1e)"
                                              : "var(--surface-2)",
                                      color:
                                        showMedal && i < 3
                                          ? "#2d1518"
                                          : "var(--text-3)",
                                    }}
                                  >
                                    {i + 1}
                                  </div>
                                </td>
                                {visibleFields.length > 0 ? (
                                  visibleFields.map((f, fi) => {
                                    const val = String(p.field_values[f.field_name] ?? "—");
                                    return (
                                      <td key={f.field_name}>
                                        {fi === 0 ? (
                                          <div className="row" style={{ gap: 8 }}>
                                            <div
                                              className={`avatar ${getAvatarColor(resolvePlayerLabel(p.field_values, primaryField))}`}
                                              style={{ width: 28, height: 28, fontSize: 10, flexShrink: 0 }}
                                            >
                                              {getInitials(resolvePlayerLabel(p.field_values, primaryField))}
                                            </div>
                                            <div style={{ minWidth: 0 }}>
                                              <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                                {val}
                                              </div>
                                              {isNotFirstRound && advancingLoaded && (
                                                <span
                                                  className={`badge ${playerEliminated ? "disabled" : "active"}`}
                                                  style={{ fontSize: 9, padding: "1px 5px", marginTop: 2, display: "inline-block" }}
                                                >
                                                  {playerEliminated ? "Eliminated" : "✓ Advanced"}
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        ) : (
                                          <span style={{ fontSize: 13, color: f.is_primary ? "var(--coral)" : undefined }}>
                                            {val}
                                          </span>
                                        )}
                                      </td>
                                    );
                                  })
                                ) : (
                                  <td>
                                    <div className="row" style={{ gap: 8 }}>
                                      <div
                                        className={`avatar ${getAvatarColor(resolvePlayerLabel(p.field_values, primaryField))}`}
                                        style={{ width: 28, height: 28, fontSize: 10, flexShrink: 0 }}
                                      >
                                        {getInitials(resolvePlayerLabel(p.field_values, primaryField))}
                                      </div>
                                      <div style={{ minWidth: 0 }}>
                                        <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                          {resolvePlayerLabel(p.field_values, primaryField)}
                                        </div>
                                        {isNotFirstRound && advancingLoaded && (
                                          <span
                                            className={`badge ${playerEliminated ? "disabled" : "active"}`}
                                            style={{ fontSize: 9, padding: "1px 5px", marginTop: 2, display: "inline-block" }}
                                          >
                                            {playerEliminated ? "Eliminated" : "✓ Advanced"}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                )}
                                {prevRounds.map((r) => (
                                  <td
                                    key={r.id}
                                    style={{ textAlign: "center" }}
                                  >
                                    <span
                                      style={{
                                        fontSize: 14,
                                        fontWeight: 700,
                                        color: "var(--sky)",
                                      }}
                                    >
                                      {prevTotals[r.id]?.[p.id] ?? 0}
                                    </span>
                                  </td>
                                ))}
                                {criteria.map((c) => {
                                  const cellKey = `${p.id}:${c.id}`;
                                  const locked = lockedCells[cellKey];
                                  const isEditing =
                                    editingCell?.playerId === p.id &&
                                    editingCell?.criterionId === c.id;
                                  const flashing = flashingCells.has(cellKey);
                                  const score = scores[cellKey];

                                  return (
                                    <td
                                      key={c.id}
                                      style={{
                                        textAlign: "center",
                                        padding: 6,
                                      }}
                                      className={flashing ? "cell-flash" : ""}
                                    >
                                      {locked && !playerEliminated ? (
                                        <div
                                          title={`Locked by ${locked}`}
                                          style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: 4,
                                            padding: "4px 8px",
                                            borderRadius: 6,
                                            background: "var(--surface-soft)",
                                            cursor: "not-allowed",
                                            fontSize: 11,
                                            color: "var(--text-3)",
                                          }}
                                        >
                                          <Icon name="lock" size={10} />{" "}
                                          {locked.split(" ")[0]}
                                        </div>
                                      ) : isEditing && !playerEliminated ? (
                                        <input
                                          ref={inputRef}
                                          type="number"
                                          value={inputValue}
                                          onChange={(e) => {
                                            const raw = e.target.value;
                                            if (raw === "") {
                                              setInputValue("");
                                              return;
                                            }
                                            const num = parseInt(raw);
                                            if (
                                              !isNaN(num) &&
                                              c.max_score !== null &&
                                              num > c.max_score
                                            ) {
                                              setInputValue(
                                                String(c.max_score),
                                              );
                                            } else {
                                              setInputValue(raw);
                                            }
                                          }}
                                          onBlur={() => commitEdit(p.id, c.id)}
                                          onKeyDown={(e) =>
                                            handleKeyDown(e, p.id, c.id)
                                          }
                                          style={{
                                            width: "100%",
                                            maxWidth: 80,
                                            background: "var(--surface)",
                                            border: "2px solid var(--coral)",
                                            borderRadius: 8,
                                            padding: "4px 8px",
                                            textAlign: "center",
                                            color: "var(--text)",
                                            fontSize: 14,
                                            fontWeight: 600,
                                            outline: "none",
                                          }}
                                          min={0}
                                          max={c.max_score ?? undefined}
                                        />
                                      ) : (
                                        <div
                                          onClick={
                                            cellReadOnly
                                              ? undefined
                                              : () => {
                                                  if (judges.length > 0) {
                                                    openJudgeModal(
                                                      p.id,
                                                      c,
                                                      resolvePlayerLabel(
                                                        p.field_values,
                                                        primaryField,
                                                      ),
                                                    );
                                                  } else {
                                                    startEdit(
                                                      p.id,
                                                      c.id,
                                                      score ?? null,
                                                    );
                                                  }
                                                }
                                          }
                                          style={{
                                            padding: "5px 10px",
                                            borderRadius: 8,
                                            cursor: cellReadOnly
                                              ? "default"
                                              : "pointer",
                                            background:
                                              score != null
                                                ? "var(--surface-soft)"
                                                : "transparent",
                                            fontSize: 14,
                                            fontWeight:
                                              score != null ? 600 : 400,
                                            color:
                                              score != null
                                                ? "var(--text)"
                                                : "var(--text-mute)",
                                            minWidth: 40,
                                            display: "inline-block",
                                            transition: "background 0.15s",
                                          }}
                                          title={
                                            cellReadOnly
                                              ? undefined
                                              : judges.length > 0
                                                ? "Click to enter judge scores"
                                                : "Click to edit"
                                          }
                                        >
                                          {score ?? "—"}
                                        </div>
                                      )}
                                    </td>
                                  );
                                })}
                                <td
                                  style={{
                                    textAlign: "center",
                                    fontSize: 16,
                                    fontWeight: 800,
                                    color: "var(--coral)",
                                  }}
                                >
                                  {p.total}
                                </td>
                              </tr>
                              {event.rounds_connected &&
                                !isLastRound &&
                                cutoffAfterIndex === i &&
                                i < displayedPlayers.length - 1 && (
                                  <tr aria-hidden="true">
                                    <td
                                      colSpan={
                                        criteria.length +
                                        2 +
                                        Math.max(1, visibleFields.length) +
                                        (isNotFirstRound
                                          ? rounds.filter(
                                              (r) =>
                                                r.order_index <
                                                (activeRound?.order_index ?? 0),
                                            ).length
                                          : 0)
                                      }
                                      style={{
                                        padding: "2px 0",
                                        pointerEvents: "none",
                                      }}
                                    >
                                      <div
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          gap: 8,
                                          padding: "0 10px",
                                          color: "var(--text-mute)",
                                          fontSize: 11,
                                        }}
                                      >
                                        <div
                                          style={{
                                            flex: 1,
                                            borderTop:
                                              "1px dashed var(--border-strong)",
                                          }}
                                        />
                                        <span
                                          style={{
                                            whiteSpace: "nowrap",
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 4,
                                          }}
                                        >
                                          <Icon name="target" size={10} /> Top{" "}
                                          {event.connected_rounds_advance_count}{" "}
                                          advance to next round
                                        </span>
                                        <div
                                          style={{
                                            flex: 1,
                                            borderTop:
                                              "1px dashed var(--border-strong)",
                                          }}
                                        />
                                      </div>
                                    </td>
                                  </tr>
                                )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {!isNotFirstRound && (
                    <Pagination
                      page={page}
                      pageSize={PAGE_SIZE}
                      total={total}
                      onChange={setPage}
                    />
                  )}
                </>
              )}
            </>
          );
        })()}
      </div>

      {/* Judge scoring modal */}
      {judgeModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: 16,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeJudgeModal();
          }}
        >
          <div
            className="bb-card col"
            style={{ width: "100%", maxWidth: 480, gap: 0 }}
          >
            <div className="card-h" style={{ marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0 }}>Judge Scores</h3>
                <div
                  style={{ fontSize: 12, color: "var(--text-3)", marginTop: 3 }}
                >
                  {judgeModal.playerLabel} &middot; {judgeModal.criterionName}
                  {judgeModal.maxScore != null && (
                    <span> &middot; max {judgeModal.maxScore} per judge</span>
                  )}
                </div>
              </div>
              <button
                className="btn ghost sm"
                onClick={closeJudgeModal}
                style={{ flexShrink: 0 }}
              >
                <Icon name="x" size={14} />
              </button>
            </div>

            {judgeScoresLoading ? (
              <Skeleton height={120} />
            ) : (
              <div className="col" style={{ gap: 10 }}>
                {judges.map((j) => (
                  <div
                    key={j.id}
                    className="row"
                    style={{ gap: 12, alignItems: "center" }}
                  >
                    <span style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>
                      {j.name}
                    </span>
                    <input
                      type="number"
                      className="input"
                      value={judgeInputs[j.id] ?? ""}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === "") {
                          setJudgeInputs((prev) => ({ ...prev, [j.id]: "" }));
                          return;
                        }
                        const num = parseInt(raw);
                        const clamped =
                          !isNaN(num) &&
                          judgeModal.maxScore !== null &&
                          num > judgeModal.maxScore
                            ? String(judgeModal.maxScore)
                            : raw;
                        setJudgeInputs((prev) => ({
                          ...prev,
                          [j.id]: clamped,
                        }));
                      }}
                      style={{ width: 90, textAlign: "center" }}
                      min={0}
                      max={judgeModal.maxScore ?? undefined}
                      placeholder="—"
                    />
                    {judgeModal.maxScore != null && (
                      <span
                        style={{
                          fontSize: 12,
                          color: "var(--text-mute)",
                          width: 52,
                        }}
                      >
                        / {judgeModal.maxScore}
                      </span>
                    )}
                  </div>
                ))}

                {(() => {
                  const vals = judges
                    .map((j) => judgeInputs[j.id])
                    .filter((v) => v !== undefined && v !== "")
                    .map((v) => parseInt(v))
                    .filter((v) => !isNaN(v));
                  const sum = vals.reduce((a, b) => a + b, 0);
                  const avg =
                    vals.length > 0 ? (sum / vals.length).toFixed(2) : null;
                  return (
                    <div
                      style={{
                        borderTop: "1px solid var(--border)",
                        marginTop: 6,
                        paddingTop: 12,
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: "var(--text-2)",
                          }}
                        >
                          Average
                        </span>
                        <span
                          style={{
                            fontSize: 20,
                            fontWeight: 800,
                            color: "var(--coral)",
                          }}
                        >
                          {avg ?? "—"}
                          {judgeModal.maxScore != null && (
                            <span
                              style={{
                                fontSize: 13,
                                fontWeight: 400,
                                color: "var(--text-3)",
                              }}
                            >
                              {" "}
                              / {judgeModal.maxScore}
                            </span>
                          )}
                        </span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: "var(--text-2)",
                          }}
                        >
                          Total
                        </span>
                        <span
                          style={{
                            fontSize: 16,
                            fontWeight: 700,
                            color: "var(--text)",
                          }}
                        >
                          {vals.length > 0 ? sum : "—"}
                          {judgeModal.maxScore != null && vals.length > 0 && (
                            <span
                              style={{
                                fontSize: 12,
                                fontWeight: 400,
                                color: "var(--text-3)",
                              }}
                            >
                              {" "}
                              / {judgeModal.maxScore * judges.length}
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                <div
                  className="row"
                  style={{ gap: 10, justifyContent: "flex-end", marginTop: 4 }}
                >
                  <button className="btn ghost" onClick={closeJudgeModal}>
                    Cancel
                  </button>
                  <button
                    className="btn primary"
                    onClick={saveJudgeScores}
                    disabled={judgeSaving}
                  >
                    {judgeSaving ? (
                      "Saving…"
                    ) : (
                      <>
                        <Icon name="check" size={14} /> Save Scores
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Right panel — live leaderboard */}
      <div className="col" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h">
            <h3>Event Total</h3>
            <span style={{ fontSize: 11, color: "var(--text-3)" }}>
              All rounds combined
            </span>
          </div>
          {leaderboard.length === 0 ? (
            <div style={{ color: "var(--text-3)", fontSize: 13 }}>
              No scores yet.
            </div>
          ) : (
            <div className="col" style={{ gap: 8 }}>
              {leaderboard.map((entry, i) => (
                <div
                  key={entry.player_id}
                  className="row"
                  style={{
                    gap: 10,
                    padding: "8px 12px",
                    background: "var(--surface-soft)",
                    borderRadius: 10,
                  }}
                >
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 11,
                      fontWeight: 800,
                      flexShrink: 0,
                      background:
                        i === 0
                          ? "var(--gold)"
                          : i === 1
                            ? "#c8c8c8"
                            : i === 2
                              ? "#cd7f32"
                              : "var(--surface-2)",
                      color: i < 3 ? "#2d1518" : "var(--text-3)",
                    }}
                  >
                    {i + 1}
                  </span>
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>
                    {entry.ign}
                  </span>
                  <span
                    style={{
                      fontSize: 14,
                      fontWeight: 800,
                      color: "var(--coral)",
                    }}
                  >
                    {entry.total_score}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bb-card">
          <div className="card-h">
            <h3>Score Entry Tips</h3>
          </div>
          <div
            className="col"
            style={{ gap: 8, fontSize: 12, color: "var(--text-3)" }}
          >
            <div className="row" style={{ gap: 6 }}>
              <Icon name="info" size={13} />
              <span>Click any cell to edit</span>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <Icon name="check" size={13} />
              <span>Press Enter or click away to save</span>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <Icon name="lock" size={13} />
              <span>Locked cells are being edited by another admin</span>
            </div>
            <div className="row" style={{ gap: 6, color: "var(--voxel)" }}>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: "var(--voxel)",
                  flexShrink: 0,
                }}
              />
              <span>Green flash = score updated in real time</span>
            </div>
            {event.rounds_connected && (
              <>
                <div
                  style={{
                    borderTop: "1px solid var(--border)",
                    margin: "2px 0",
                  }}
                />
                <div className="row" style={{ gap: 6, color: "var(--sky)" }}>
                  <Icon name="target" size={13} />
                  <span>
                    Top {event.connected_rounds_advance_count} per round advance
                  </span>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <Icon name="info" size={13} />
                  <span>Tied participants at the cutoff all advance</span>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <Icon name="trophy" size={13} />
                  <span>Final standings use total score across all rounds</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function resolvePlayerLabel(
  fieldValues: Record<string, string | number>,
  primaryField: string | null,
): string {
  // Use the configured primary field first
  if (
    primaryField &&
    fieldValues[primaryField] != null &&
    String(fieldValues[primaryField]).trim()
  ) {
    return String(fieldValues[primaryField]);
  }

  const entries = Object.entries(fieldValues);

  // Fallback: prefer a name-like field (Full Name, IGN, Name, …)
  const nameEntry = entries.find(([key]) => /name|ign/i.test(key));
  if (nameEntry && String(nameEntry[1]).trim()) return String(nameEntry[1]);

  // Fallback: email-like field
  const emailEntry = entries.find(
    ([key, val]) =>
      /email/i.test(key) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val)),
  );
  if (emailEntry && String(emailEntry[1]).trim()) return String(emailEntry[1]);

  const fallback = entries[1] ?? entries[0];
  return fallback ? String(fallback[1]) : "Unknown";
}

// Rendered with position:fixed so cursor positions (raw clientX/clientY) always
// map correctly regardless of scroll or container layout.
function RemoteAdminCursors({ cursors }: { cursors: ScorePresenceCursor[] }) {
  if (cursors.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: 9999,
      }}
    >
      {cursors.map((cursor) => {
        const color = cursorColor(cursor.admin_id);
        const name = cursor.admin_name.split(" ")[0] || "Admin";

        return (
          <div
            key={cursor.admin_id}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              // translate with px values positions relative to the fixed viewport origin
              transform: `translate(${cursor.cursor_x}px, ${cursor.cursor_y}px)`,
              transition: "transform 55ms linear",
              willChange: "transform",
            }}
          >
            {/* Arrow cursor */}
            <svg
              width="20"
              height="24"
              viewBox="0 0 20 24"
              fill="none"
              style={{
                display: "block",
                filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.3))",
              }}
            >
              <path
                d="M3 1L3 20L7.5 15L11 22.5L13.5 21.5L10 14H17L3 1Z"
                fill={color}
                stroke="white"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
            {/* Name label */}
            <div
              style={{
                position: "absolute",
                top: 20,
                left: 14,
                padding: "3px 8px",
                borderRadius: 6,
                background: color,
                color: "white",
                fontSize: 11,
                fontWeight: 700,
                lineHeight: 1.4,
                whiteSpace: "nowrap",
                boxShadow: "0 2px 10px rgba(0,0,0,0.22)",
              }}
            >
              {name}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function cursorColor(id: string) {
  const colors = [
    "#ec5751",
    "#6bce4d",
    "#7ab8e6",
    "#f5b945",
    "#bd7df0",
    "#34d3b4",
  ];
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return colors[Math.abs(hash) % colors.length];
}
