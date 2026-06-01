"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { Icon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { PRESET_COLORS, DEFAULT_THEME_COLOR, applyTheme } from "@/lib/theme";
import { getAvatarColor, getInitials } from "@/lib/utils";
import { useUpdateAdmin } from "@/components/layout/AdminContext";
import type { Admin, Settings, SiteConfig, StreamConfig } from "@/types";

interface Props {
  admin: Admin;
  settings: Settings | null;
  siteConfig: SiteConfig | null;
  events: { id: string; name: string }[];
  rounds: { id: string; event_id: string; name: string; order_index: number }[];
}

type Section =
  | "appearance"
  | "scoreboard"
  | "account"
  | "security"
  | "site-config";

export function SettingsClient({ admin, settings, siteConfig, events, rounds }: Props) {
  const { toast } = useToast();
  const isSuperAdmin = admin.role === "super_admin";
  const [section, setSection] = useState<Section>("appearance");

  const SECTIONS = [
    {
      id: "appearance" as Section,
      label: "Appearance",
      icon: "sparkle",
      desc: "Theme & colors",
    },
    ...(isSuperAdmin
      ? [
          {
            id: "scoreboard" as Section,
            label: "Scoreboard",
            icon: "scores",
            desc: "Live panel options",
          },
          {
            id: "site-config" as Section,
            label: "Site Config",
            icon: "settings",
            desc: "Name, logo & metadata",
          },
        ]
      : []),
    {
      id: "account" as Section,
      label: "Account",
      icon: "admins",
      desc: "Personal info",
    },
    {
      id: "security" as Section,
      label: "Security",
      icon: "lock",
      desc: "Password & sessions",
    },
  ];

  return (
    <div className="bb-grid-aside-l">
      {/* Section nav */}
      <div
        className="bb-card tight"
        style={{ padding: 10, height: "fit-content" }}
      >
        <div className="col" style={{ gap: 4 }}>
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSection(s.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "11px 12px",
                borderRadius: 11,
                color: section === s.id ? "white" : "var(--text-2)",
                background: section === s.id ? "var(--coral)" : "transparent",
                transition: "all 0.15s",
                textAlign: "left",
                cursor: "pointer",
                border: "none",
                fontFamily: "inherit",
                width: "100%",
              }}
            >
              <Icon name={s.icon} size={16} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{s.label}</div>
                <div
                  style={{
                    fontSize: 11,
                    color:
                      section === s.id
                        ? "rgba(255,255,255,0.8)"
                        : "var(--text-3)",
                  }}
                >
                  {s.desc}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="bb-card">
        {section === "appearance" && (
          <AppearanceSection admin={admin} siteConfig={siteConfig} />
        )}
        {section === "scoreboard" && isSuperAdmin && (
          <ScoreboardSection
            admin={admin}
            settings={settings}
            siteConfig={siteConfig}
            events={events}
            rounds={rounds}
          />
        )}
        {section === "site-config" && isSuperAdmin && (
          <SiteConfigSection siteConfig={siteConfig} />
        )}
        {section === "account" && <AccountSection admin={admin} />}
        {section === "security" && <SecuritySection admin={admin} />}
      </div>
    </div>
  );
}

function AppearanceSection({
  admin,
  siteConfig,
}: {
  admin: Admin;
  siteConfig: SiteConfig | null;
}) {
  const { toast } = useToast();
  const [bgColor, setBgColor] = useState(
    admin.background_color ?? DEFAULT_THEME_COLOR,
  );
  const [saving, setSaving] = useState(false);

  function pickColor(c: string) {
    setBgColor(c);
    applyTheme(c);
  }

  async function save() {
    setSaving(true);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ background_color: bgColor }),
    });
    if (!res.ok) {
      setSaving(false);
      toast("Failed to save appearance", "error");
      return;
    }
    setSaving(false);
    toast("Appearance saved!");
  }

  return (
    <div className="col" style={{ gap: 18 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Appearance</h3>
        <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
          Customize the look of your {siteConfig?.site_name ?? "BLOCKBOARD"}{" "}
          instance.
        </p>
      </div>

      <div className="field" style={{ maxWidth: 400 }}>
        <label>Background Color</label>
        <div
          className="row"
          style={{ gap: 8, marginBottom: 10, flexWrap: "wrap" }}
        >
          {PRESET_COLORS.map((c) => (
            <span
              key={c}
              className={`swatch${bgColor === c ? " active" : ""}`}
              style={{ background: c }}
              onClick={() => pickColor(c)}
            />
          ))}
        </div>
      </div>

      <div className="field">
        <label>Live Preview</label>
        <div
          style={{
            borderRadius: 18,
            overflow: "hidden",
            border: "1px solid var(--border)",
          }}
        >
          <div
            style={{
              background: bgColor,
              padding: 30,
              minHeight: 180,
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            />
            <div style={{ position: "relative" }}>
              <div
                style={{
                  fontSize: 11,
                  color: "rgba(255,255,255,0.6)",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  marginBottom: 4,
                }}
              >
                Preview
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "white" }}>
                This is how your dashboard background will look.
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <span
                  style={{
                    padding: "6px 12px",
                    background: "rgba(255,255,255,0.08)",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "white",
                  }}
                >
                  Sample card
                </span>
                <span
                  style={{
                    padding: "6px 12px",
                    background: "var(--coral)",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "white",
                  }}
                >
                  Active state
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <button className="btn primary" onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save Appearance"}
        </button>
      </div>
    </div>
  );
}

function NumberControl({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const safeValue = Number.isFinite(value) ? value : min;
  return (
    <div className="bbnum">
      <button
        type="button"
        className="bbnum-btn"
        onClick={() => onChange(Math.max(min, safeValue - 1))}
        disabled={safeValue <= min}
        aria-label="Decrement"
      >
        <Icon name="minus" size={12} />
      </button>
      <input
        className="bbnum-input"
        type="text"
        inputMode="numeric"
        value={safeValue}
        onChange={(e) => {
          const next = Number(e.target.value);
          if (!Number.isNaN(next)) onChange(Math.max(min, Math.min(max, next)));
        }}
      />
      <button
        type="button"
        className="bbnum-btn"
        onClick={() => onChange(Math.min(max, safeValue + 1))}
        disabled={safeValue >= max}
        aria-label="Increment"
      >
        <Icon name="plus" size={12} />
      </button>
    </div>
  );
}

const DEFAULT_STREAMS: StreamConfig[] = [
  { on: false, name: "Main Stage", url: "" },
  { on: false, name: "Cam 2", url: "" },
  { on: false, name: "Cam 3", url: "" },
];

function ScoreboardSection({
  admin,
  settings,
  siteConfig,
  events,
  rounds,
}: {
  admin: Admin;
  settings: Settings | null;
  siteConfig: SiteConfig | null;
  events: { id: string; name: string }[];
  rounds: { id: string; event_id: string; name: string; order_index: number }[];
}) {
  const { toast } = useToast();

  // Dashboard panel (settings table)
  const [topN, setTopN] = useState(settings?.scoreboard_count ?? 5);
  const [title, setTitle] = useState(
    settings?.scoreboard_title ?? "Top Players",
  );

  // Public scoreboard page (site_config)
  const [sbTheme, setSbTheme] = useState(
    siteConfig?.scoreboard_theme ?? "default",
  );
  const [sbMode, setSbMode] = useState(siteConfig?.scoreboard_mode ?? "auto");
  const [sbStartISO, setSbStartISO] = useState(
    siteConfig?.scoreboard_start_iso ?? "",
  );
  const [sbStreams, setSbStreams] = useState<StreamConfig[]>(
    siteConfig?.scoreboard_streams?.length
      ? siteConfig.scoreboard_streams
      : DEFAULT_STREAMS,
  );
  const origStartISO = siteConfig?.scoreboard_start_iso ?? "";

  // Winners page (site_config)
  const [winnersEventId, setWinnersEventId] = useState<string>(
    siteConfig?.winners_event_id ?? "",
  );
  const [winnersRoundId, setWinnersRoundId] = useState<string>(
    siteConfig?.winners_round_id ?? "",
  );
  const [winnersCount, setWinnersCount] = useState(
    siteConfig?.winners_count ?? 10,
  );
  const [winnersConfetti, setWinnersConfetti] = useState(
    siteConfig?.winners_confetti ?? true,
  );
  const [winnersShowPoints, setWinnersShowPoints] = useState(
    siteConfig?.winners_show_points ?? true,
  );

  const [saving, setSaving] = useState(false);

  const THEMES = ["default", "vesak", "awurudu", "christmas"] as const;
  const THEME_LABELS: Record<string, string> = {
    default: "Default",
    vesak: "Vesak",
    awurudu: "Awurudu",
    christmas: "Christmas",
  };
  const MODES: Array<[string, string]> = [
    ["auto", "Auto"],
    ["countdown", "Countdown"],
    ["live", "Live"],
  ];

  const MAX_STREAMS = 15;

  function updateStream(idx: number, patch: Partial<StreamConfig>) {
    setSbStreams(sbStreams.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }

  function addStream() {
    if (sbStreams.length >= MAX_STREAMS) return;
    setSbStreams([...sbStreams, { on: false, name: `Stream ${sbStreams.length + 1}`, url: "" }]);
  }

  function removeStream(idx: number) {
    setSbStreams(sbStreams.filter((_, i) => i !== idx));
  }

  async function save() {
    setSaving(true);
    const siteConfigPayload: Record<string, unknown> = {
      scoreboard_theme: sbTheme,
      scoreboard_mode: sbMode,
      scoreboard_start_iso: sbStartISO,
      scoreboard_streams: sbStreams,
      winners_event_id: winnersEventId || null,
      winners_round_id: winnersRoundId || null,
      winners_count: winnersCount,
      winners_confetti: winnersConfetti,
      winners_show_points: winnersShowPoints,
    };
    if (sbStartISO !== origStartISO) {
      siteConfigPayload.scoreboard_created_at_ms = Date.now();
    }

    await Promise.all([
      fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settingsId: settings?.id,
          scoreboard_count: topN,
          scoreboard_title: title,
          details: `Updated scoreboard settings: count=${topN}, title="${title}"`,
        }),
      }),
      fetch("/api/site-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(siteConfigPayload),
      }),
    ]);
    setSaving(false);
    toast("Scoreboard settings saved!");
  }

  return (
    <div className="col" style={{ gap: 24 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Scoreboard</h3>
        <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
          Configure the live panel, public scoreboard page, and winners page.
        </p>
      </div>

      {/* ── Dashboard Panel ── */}
      <div
        className="col"
        style={{
          gap: 14,
          paddingBottom: 20,
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: "var(--text-2)",
            textTransform: "uppercase",
            letterSpacing: "0.07em",
          }}
        >
          Dashboard Panel
        </div>

        <div
          className="row"
          style={{ gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}
        >
          {/* <div className="field" style={{ width: 160 }}>
            <label>Top Players Count</label>
            <NumberControl value={topN} min={1} max={20} onChange={setTopN} />
            <span className="helper">Shown in the live panel (1–20).</span>
          </div> */}
          <div className="field" style={{ flex: 1, minWidth: 200 }}>
            <label>Panel Title</label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Top Players"
            />
            <span className="helper">
              Label above the live scoreboard panel.
            </span>
          </div>
        </div>
      </div>

      {/* ── Public Scoreboard Page ── */}
      <div
        className="col"
        style={{
          gap: 14,
          paddingBottom: 20,
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: "var(--text-2)",
            textTransform: "uppercase",
            letterSpacing: "0.07em",
          }}
        >
          Public Scoreboard Page
        </div>

        <div className="field">
          <label>Theme</label>
          <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
            {THEMES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSbTheme(t)}
                style={{
                  padding: "6px 14px",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 500,
                  border: "1px solid var(--border)",
                  cursor: "pointer",
                  background:
                    sbTheme === t ? "var(--coral)" : "var(--surface-2)",
                  color: sbTheme === t ? "white" : "var(--text-1)",
                }}
              >
                {THEME_LABELS[t]}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>Mode</label>
          <div className="row" style={{ gap: 6 }}>
            {MODES.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSbMode(id)}
                style={{
                  padding: "6px 14px",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 500,
                  border: "1px solid var(--border)",
                  cursor: "pointer",
                  background:
                    sbMode === id ? "var(--coral)" : "var(--surface-2)",
                  color: sbMode === id ? "white" : "var(--text-1)",
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="helper">
            Auto switches countdown → live when the start time passes.
          </span>
        </div>

        {sbMode !== "live" && (
          <div className="field" style={{ maxWidth: 280 }}>
            <label>Event Start Time</label>
            <input
              className="input"
              type="datetime-local"
              value={sbStartISO}
              onChange={(e) => setSbStartISO(e.target.value)}
            />
            <span className="helper">
              Countdown target and live-switch trigger.
            </span>
          </div>
        )}

        <div className="field">
          <label>YouTube Live Streams</label>
          <div className="col" style={{ gap: 8 }}>
            {sbStreams.map((stream, idx) => (
              <div
                key={idx}
                className="col"
                style={{
                  gap: 6,
                  padding: 12,
                  borderRadius: 10,
                  background: "var(--surface-soft)",
                  border: "1px solid var(--border)",
                }}
              >
                <div className="row" style={{ gap: 8, alignItems: "center" }}>
                  <input
                    className="input"
                    style={{ flex: 1 }}
                    value={stream.name}
                    onChange={(e) =>
                      updateStream(idx, { name: e.target.value })
                    }
                    placeholder={`Stream ${idx + 1} name`}
                  />
                  <button
                    type="button"
                    role="switch"
                    aria-checked={stream.on}
                    onClick={() => updateStream(idx, { on: !stream.on })}
                    style={{
                      width: 40,
                      height: 22,
                      borderRadius: 11,
                      border: "none",
                      cursor: "pointer",
                      flexShrink: 0,
                      background: stream.on
                        ? "var(--coral)"
                        : "var(--surface-2)",
                      position: "relative",
                      transition: "background 0.2s",
                    }}
                  >
                    <span
                      style={{
                        position: "absolute",
                        top: 3,
                        width: 16,
                        height: 16,
                        borderRadius: "50%",
                        background: "white",
                        transition: "left 0.2s",
                        left: stream.on ? 21 : 3,
                        boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
                      }}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeStream(idx)}
                    title="Remove stream"
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      border: "1px solid var(--border)",
                      background: "var(--surface-2)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      color: "var(--text-2)",
                    }}
                  >
                    <Icon name="trash" size={13} />
                  </button>
                </div>
                {stream.on && (
                  <input
                    className="input"
                    value={stream.url}
                    onChange={(e) => updateStream(idx, { url: e.target.value })}
                    placeholder="YouTube URL or video ID"
                  />
                )}
              </div>
            ))}
          </div>
          {sbStreams.length < MAX_STREAMS && (
            <button
              type="button"
              className="btn ghost sm"
              onClick={addStream}
              style={{ alignSelf: "flex-start", marginTop: 4 }}
            >
              <Icon name="plus" size={14} />
              Add Stream
            </button>
          )}
          <span className="helper">
            Active streams are shown on the live scoreboard page ({sbStreams.length}/{MAX_STREAMS}).
          </span>
        </div>
      </div>

      {/* ── Winners Page ── */}
      <div className="col" style={{ gap: 14 }}>
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: "var(--text-2)",
            textTransform: "uppercase",
            letterSpacing: "0.07em",
          }}
        >
          Winners Page
        </div>

        <div className="field" style={{ maxWidth: 360 }}>
          <label>Winners Event</label>
          <select
            className="input"
            value={winnersEventId}
            onChange={(e) => {
              setWinnersEventId(e.target.value);
              setWinnersRoundId("");
            }}
          >
            <option value="">— No event selected —</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name}
              </option>
            ))}
          </select>
          <span className="helper">
            The winners page shows top scorers from this event.
          </span>
        </div>

        {winnersEventId && (
          <div className="field">
            <label>Score Basis</label>
            <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setWinnersRoundId("")}
                style={{
                  padding: "6px 14px",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 500,
                  border: "1px solid var(--border)",
                  cursor: "pointer",
                  background: winnersRoundId === "" ? "var(--coral)" : "var(--surface-2)",
                  color: winnersRoundId === "" ? "white" : "var(--text-1)",
                }}
              >
                Total Score
              </button>
              {rounds
                .filter((r) => r.event_id === winnersEventId)
                .map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setWinnersRoundId(r.id)}
                    style={{
                      padding: "6px 14px",
                      borderRadius: 8,
                      fontSize: 13,
                      fontWeight: 500,
                      border: "1px solid var(--border)",
                      cursor: "pointer",
                      background: winnersRoundId === r.id ? "var(--coral)" : "var(--surface-2)",
                      color: winnersRoundId === r.id ? "white" : "var(--text-1)",
                    }}
                  >
                    {r.name}
                  </button>
                ))}
            </div>
            <span className="helper">
              Winners are ranked by{" "}
              {winnersRoundId
                ? `scores from the selected round`
                : `total scores across all rounds`}
              .
            </span>
          </div>
        )}

        <div className="field" style={{ maxWidth: 200 }}>
          <label>Winners Shown</label>
          <NumberControl
            value={winnersCount}
            min={3}
            max={100}
            onChange={setWinnersCount}
          />
          <span className="helper">
            Maximum number of winners displayed (3–100).
          </span>
        </div>

        <div className="field">
          <label>Reveal Winners</label>
          <div className="row" style={{ gap: 12, alignItems: "center" }}>
            <button
              type="button"
              role="switch"
              aria-checked={winnersConfetti}
              onClick={() => setWinnersConfetti((v) => !v)}
              style={{
                width: 44,
                height: 24,
                borderRadius: 12,
                border: "none",
                cursor: "pointer",
                background: winnersConfetti
                  ? "var(--coral)"
                  : "var(--surface-2)",
                position: "relative",
                flexShrink: 0,
                transition: "background 0.2s",
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: 3,
                  left: winnersConfetti ? 23 : 3,
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  background: "white",
                  transition: "left 0.2s",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
                }}
              />
            </button>
            <span
              style={{
                fontSize: 13,
                color: winnersConfetti ? "var(--text-1)" : "var(--text-3)",
                fontWeight: 500,
              }}
            >
              {winnersConfetti ? "Enabled" : "Disabled"}
            </span>
          </div>
          <span className="helper">
            Fire confetti when the winners are revealed.
          </span>
        </div>

        <div className="field">
          <label>Show Points</label>
          <div className="row" style={{ gap: 12, alignItems: "center" }}>
            <button
              type="button"
              role="switch"
              aria-checked={winnersShowPoints}
              onClick={() => setWinnersShowPoints((v) => !v)}
              style={{
                width: 44,
                height: 24,
                borderRadius: 12,
                border: "none",
                cursor: "pointer",
                background: winnersShowPoints
                  ? "var(--coral)"
                  : "var(--surface-2)",
                position: "relative",
                flexShrink: 0,
                transition: "background 0.2s",
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: 3,
                  left: winnersShowPoints ? 23 : 3,
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  background: "white",
                  transition: "left 0.2s",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
                }}
              />
            </button>
            <span
              style={{
                fontSize: 13,
                color: winnersShowPoints ? "var(--text-1)" : "var(--text-3)",
                fontWeight: 500,
              }}
            >
              {winnersShowPoints ? "Visible" : "Hidden"}
            </span>
          </div>
          <span className="helper">
            Show or hide point totals on the winners page.
          </span>
        </div>
      </div>

      <div>
        <button className="btn primary" onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save Scoreboard Settings"}
        </button>
      </div>
    </div>
  );
}

function SiteConfigSection({ siteConfig }: { siteConfig: SiteConfig | null }) {
  const { toast } = useToast();
  const router = useRouter();
  const [siteName, setSiteName] = useState(
    siteConfig?.site_name ?? "BLOCKBOARD",
  );
  const [logoChar, setLogoChar] = useState(siteConfig?.logo_char ?? "B");
  const [logoUrl, setLogoUrl] = useState<string | null>(
    siteConfig?.logo_url ?? null,
  );
  const [logoWidth, setLogoWidth] = useState(siteConfig?.logo_width ?? 28);
  const [logoHeight, setLogoHeight] = useState(siteConfig?.logo_height ?? 28);
  const [siteTitle, setSiteTitle] = useState(
    siteConfig?.site_title ?? "BLOCKBOARD — Minecraft Event Scoreboard",
  );
  const [siteDesc, setSiteDesc] = useState(
    siteConfig?.site_description ??
      "Minecraft team event scoreboard admin dashboard",
  );
  const [loginHeadline, setLoginHeadline] = useState(
    siteConfig?.login_headline ?? "Score every block.\nCrown every champion.",
  );
  const [loginSubtext, setLoginSubtext] = useState(
    siteConfig?.login_subtext ??
      "The admin command center for your community's Minecraft tournaments. Multi-round scoring, real-time leaderboards, and audit-ready event records.",
  );
  const [cursorEnabled, setCursorEnabled] = useState(
    siteConfig?.cursor_tracking_enabled ?? false,
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/site-config/upload", {
      method: "POST",
      body: form,
    });
    setUploading(false);
    if (!res.ok) {
      const { error } = await res.json();
      toast(error ?? "Upload failed", "error");
      return;
    }
    const { url } = await res.json();
    setLogoUrl(url);
    toast("Logo uploaded!");
    e.target.value = "";
  }

  async function save() {
    if (!siteName.trim() || !siteTitle.trim()) {
      toast("Site name and page title are required", "error");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/site-config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        site_name: siteName,
        logo_char: logoChar,
        logo_url: logoUrl,
        logo_width: logoWidth,
        logo_height: logoHeight,
        site_title: siteTitle,
        site_description: siteDesc,
        login_headline: loginHeadline,
        login_subtext: loginSubtext,
        cursor_tracking_enabled: cursorEnabled,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      toast("Failed to save site config", "error");
      return;
    }
    toast("Site config saved!");
    router.refresh();
  }

  const hasLogo = !!logoUrl;

  return (
    <div className="col" style={{ gap: 18 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
          Site Config
        </h3>
        <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
          Manage site name, logo, and HTML metadata.
        </p>
      </div>

      <div className="col" style={{ gap: 18, maxWidth: 480 }}>
        {/* Logo upload */}
        <div className="field">
          <label>Site Logo</label>
          <div className="row" style={{ gap: 16, alignItems: "flex-start" }}>
            {/* Preview box */}
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: 14,
                background: hasLogo ? "var(--surface-soft)" : "var(--coral)",
                border: "1px solid var(--border)",
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
                overflow: "hidden",
              }}
            >
              {hasLogo ? (
                <img
                  src={logoUrl!}
                  alt="Logo preview"
                  style={{
                    width: logoWidth,
                    height: logoHeight,
                    objectFit: "contain",
                    display: "block",
                  }}
                />
              ) : (
                <span style={{ color: "white", fontWeight: 800, fontSize: 28 }}>
                  {logoChar || "B"}
                </span>
              )}
            </div>

            <div className="col" style={{ gap: 8, flex: 1 }}>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 14px",
                  borderRadius: 8,
                  cursor: uploading ? "not-allowed" : "pointer",
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                  fontSize: 13,
                  fontWeight: 500,
                  color: "var(--text-1)",
                  opacity: uploading ? 0.6 : 1,
                }}
              >
                <Icon name="camera" size={14} />
                {uploading ? "Uploading…" : "Upload image"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
                  style={{ display: "none" }}
                  onChange={handleLogoUpload}
                  disabled={uploading}
                />
              </label>
              <span className="helper">
                JPG, PNG, GIF, WebP or SVG · max 2 MB
              </span>
              {hasLogo && (
                <button
                  className="btn ghost sm"
                  style={{ alignSelf: "flex-start", color: "var(--coral)" }}
                  onClick={() => setLogoUrl(null)}
                >
                  Remove image
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Dimensions — only shown when an image is set */}
        {hasLogo && (
          <div className="field">
            <label>Display Size</label>
            <div className="row" style={{ gap: 12, alignItems: "center" }}>
              <div className="col" style={{ gap: 4 }}>
                <span style={{ fontSize: 11, color: "var(--text-3)" }}>
                  Width (px)
                </span>
                <input
                  className="input"
                  type="number"
                  min={8}
                  max={200}
                  value={logoWidth}
                  onChange={(e) =>
                    setLogoWidth(
                      Math.max(8, Math.min(200, Number(e.target.value))),
                    )
                  }
                  style={{ width: 80 }}
                />
              </div>
              <span style={{ color: "var(--text-3)", marginTop: 18 }}>×</span>
              <div className="col" style={{ gap: 4 }}>
                <span style={{ fontSize: 11, color: "var(--text-3)" }}>
                  Height (px)
                </span>
                <input
                  className="input"
                  type="number"
                  min={8}
                  max={200}
                  value={logoHeight}
                  onChange={(e) =>
                    setLogoHeight(
                      Math.max(8, Math.min(200, Number(e.target.value))),
                    )
                  }
                  style={{ width: 80 }}
                />
              </div>
            </div>
            <span className="helper">
              Controls the rendered size in the sidebar. Max 200×200.
            </span>
          </div>
        )}

        {/* Fallback char — shown when no image */}
        {!hasLogo && (
          <div className="row" style={{ gap: 14, alignItems: "flex-start" }}>
            <div className="field" style={{ flex: 1 }}>
              <label>Site Name</label>
              <input
                className="input"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                placeholder={siteConfig?.site_name ?? "e.g. BLOCKBOARD"}
              />
              <span className="helper">Shown in the sidebar tooltip.</span>
            </div>
            <div className="field" style={{ width: 110 }}>
              <label>Fallback Character</label>
              <input
                className="input"
                value={logoChar}
                onChange={(e) => setLogoChar(e.target.value.slice(0, 2))}
                placeholder="B"
                style={{ textAlign: "center", fontWeight: 800, fontSize: 18 }}
              />
              <span className="helper">Shown when no image is set.</span>
            </div>
          </div>
        )}

        {/* Site name when image is set */}
        {hasLogo && (
          <div className="field">
            <label>Site Name</label>
            <input
              className="input"
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              placeholder={siteConfig?.site_name ?? "e.g. BLOCKBOARD"}
            />
            <span className="helper">Shown in the sidebar tooltip.</span>
          </div>
        )}

        <div className="field">
          <label>Page Title</label>
          <input
            className="input"
            value={siteTitle}
            onChange={(e) => setSiteTitle(e.target.value)}
            placeholder={
              siteConfig?.site_title ??
              `${siteConfig?.site_name ?? "e.g. BLOCKBOARD"} — Minecraft Event Scoreboard`
            }
          />
          <span className="helper">
            Used as the HTML {"<title>"} tag in the browser tab.
          </span>
        </div>

        <div className="field">
          <label>Page Description</label>
          <textarea
            className="input"
            value={siteDesc}
            onChange={(e) => setSiteDesc(e.target.value)}
            placeholder="e.g. Minecraft team event scoreboard admin dashboard"
            rows={3}
            style={{ resize: "vertical" }}
          />
          <span className="helper">
            Used as the HTML meta description for SEO.
          </span>
        </div>

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 18 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "var(--text-2)",
              textTransform: "uppercase",
              letterSpacing: "0.07em",
              marginBottom: 14,
            }}
          >
            Score Entry
          </div>
          <div className="field">
            <label>Live Cursor Tracking</label>
            <div className="row" style={{ gap: 12, alignItems: "center" }}>
              <button
                role="switch"
                aria-checked={cursorEnabled}
                onClick={() => setCursorEnabled((v) => !v)}
                style={{
                  width: 44,
                  height: 24,
                  borderRadius: 12,
                  border: "none",
                  cursor: "pointer",
                  background: cursorEnabled
                    ? "var(--coral)"
                    : "var(--surface-2)",
                  position: "relative",
                  flexShrink: 0,
                  transition: "background 0.2s",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    top: 3,
                    left: cursorEnabled ? 23 : 3,
                    width: 18,
                    height: 18,
                    borderRadius: "50%",
                    background: "white",
                    transition: "left 0.2s",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
                  }}
                />
              </button>
              <span
                style={{
                  fontSize: 13,
                  color: cursorEnabled ? "var(--text-1)" : "var(--text-3)",
                  fontWeight: 500,
                }}
              >
                {cursorEnabled ? "Enabled" : "Disabled"}
              </span>
            </div>
            <span className="helper">
              When enabled, admins can see each other&apos;s live cursor on the
              score entry page.
            </span>
          </div>
        </div>

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 18 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "var(--text-2)",
              textTransform: "uppercase",
              letterSpacing: "0.07em",
              marginBottom: 14,
            }}
          >
            Login Page Content
          </div>
          <div className="col" style={{ gap: 14 }}>
            <div className="field">
              <label>Headline</label>
              <textarea
                className="input"
                value={loginHeadline}
                onChange={(e) => setLoginHeadline(e.target.value)}
                placeholder={"Score every block.\nCrown every champion."}
                rows={3}
                style={{ resize: "vertical", fontWeight: 700 }}
              />
              <span className="helper">
                Each line break becomes a new line in the heading. Shown on the
                left panel of the login screen.
              </span>
            </div>
            <div className="field">
              <label>Subtext</label>
              <textarea
                className="input"
                value={loginSubtext}
                onChange={(e) => setLoginSubtext(e.target.value)}
                placeholder="The admin command center for your community's Minecraft tournaments..."
                rows={4}
                style={{ resize: "vertical" }}
              />
              <span className="helper">
                Shown below the headline on the login screen.
              </span>
            </div>
          </div>
        </div>

        <div className="field">
          <label>Preview</label>
          <div
            className="bb-card tight"
            style={{ background: "var(--surface-soft)" }}
          >
            <div
              style={{
                fontSize: 11,
                color: "var(--text-3)",
                marginBottom: 6,
                textTransform: "uppercase",
                letterSpacing: "0.07em",
              }}
            >
              Sidebar logo
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: hasLogo ? "var(--surface-2)" : "var(--coral)",
                  border: hasLogo ? "1px solid var(--border)" : "none",
                  display: "grid",
                  placeItems: "center",
                  overflow: "hidden",
                }}
              >
                {hasLogo ? (
                  <img
                    src={logoUrl!}
                    alt=""
                    style={{
                      width: logoWidth,
                      height: logoHeight,
                      objectFit: "contain",
                    }}
                  />
                ) : (
                  <span
                    style={{ color: "white", fontWeight: 800, fontSize: 16 }}
                  >
                    {logoChar || "B"}
                  </span>
                )}
              </div>
              <span style={{ fontSize: 13, fontWeight: 600 }}>
                {siteName || siteConfig?.site_name || "BLOCKBOARD"}
              </span>
            </div>
            <div
              style={{
                fontSize: 11,
                color: "var(--text-3)",
                marginBottom: 4,
                textTransform: "uppercase",
                letterSpacing: "0.07em",
              }}
            >
              Browser tab
            </div>
            <div
              style={{
                background: "var(--surface-2)",
                borderRadius: 8,
                padding: "6px 12px",
                fontSize: 12,
                fontWeight: 500,
              }}
            >
              {siteTitle ||
                siteConfig?.site_title ||
                `${siteConfig?.site_name ?? "BLOCKBOARD"} — Minecraft Event Scoreboard`}
            </div>
          </div>
        </div>
      </div>

      <div>
        <button
          className="btn primary"
          onClick={save}
          disabled={saving || uploading}
        >
          {saving ? "Saving…" : "Save Site Config"}
        </button>
      </div>
    </div>
  );
}

function AccountSection({ admin }: { admin: Admin }) {
  const { toast } = useToast();
  const [fullName, setFullName] = useState(admin.name);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(admin.avatar_url ?? "");
  const updateAdmin = useUpdateAdmin();

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      toast("File too large (max 1MB)", "error");
      return;
    }
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/profile/avatar", {
      method: "POST",
      body: form,
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error ?? "Failed to upload avatar", "error");
      setUploading(false);
      return;
    }
    setAvatarUrl(data.url);
    updateAdmin({ avatar_url: data.url });
    setUploading(false);
    toast("Avatar updated!");
  }

  async function save() {
    setSaving(true);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: fullName.trim() }),
    });
    setSaving(false);
    toast("Account updated!");
  }

  return (
    <div className="col" style={{ gap: 18 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Account</h3>
        <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
          Update your personal information.
        </p>
      </div>

      <div className="row" style={{ gap: 20, alignItems: "flex-start" }}>
        <div className="col" style={{ gap: 8, alignItems: "center" }}>
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={admin.name}
              style={{
                width: 96,
                height: 96,
                borderRadius: "50%",
                objectFit: "cover",
                border: "3px solid var(--border-strong)",
              }}
            />
          ) : (
            <div
              className={`avatar ${getAvatarColor(admin.name)} xl`}
              style={{ width: 96, height: 96 }}
            >
              {getInitials(admin.name)}
            </div>
          )}
          <label
            className="btn ghost sm"
            style={{
              cursor: uploading ? "not-allowed" : "pointer",
              opacity: uploading ? 0.6 : 1,
            }}
          >
            <Icon name="camera" size={12} />{" "}
            {uploading ? "Uploading…" : "Upload Photo"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              style={{ display: "none" }}
              onChange={handleAvatarUpload}
              disabled={uploading}
            />
          </label>
          <span className="muted" style={{ fontSize: 10, textAlign: "center" }}>
            JPG or PNG
            <br />
            max 1MB
          </span>
        </div>

        <div className="col" style={{ gap: 14, flex: 1, maxWidth: 480 }}>
          <div className="field">
            <label>Full Name</label>
            <input
              className="input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
            />
          </div>
          <div className="field">
            <label>Email Address</label>
            <input
              className="input"
              value={admin.email}
              readOnly
              style={{ opacity: 0.6 }}
            />
            <span className="helper">
              Changing your email will require re-verification.
            </span>
          </div>
          <div className="field">
            <label>Role</label>
            <input
              className="input"
              value={admin.role === "super_admin" ? "Super Admin" : "Admin"}
              readOnly
              style={{ opacity: 0.6 }}
            />
          </div>
        </div>
      </div>

      <div>
        <button
          className="btn primary"
          onClick={save}
          disabled={saving || !fullName.trim()}
        >
          {saving ? "Saving…" : "Save Account"}
        </button>
      </div>
    </div>
  );
}

function SecuritySection({ admin }: { admin: Admin }) {
  const { toast } = useToast();
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function pwdStrength(pwd: string) {
    if (!pwd) return 0;
    let s = 0;
    if (pwd.length >= 8) s++;
    if (/[A-Z]/.test(pwd)) s++;
    if (/[0-9]/.test(pwd)) s++;
    if (/[^A-Za-z0-9]/.test(pwd)) s++;
    return s;
  }

  const strength = pwdStrength(newPwd);
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][strength];
  const strengthColor = [
    "",
    "var(--coral)",
    "var(--gold)",
    "var(--sky)",
    "var(--voxel)",
  ][strength];

  async function handleChangePwd() {
    const errs: Record<string, string> = {};
    if (!currentPwd) errs.current = "This field is required.";
    if (!newPwd) errs.new = "This field is required.";
    else if (newPwd.length < 8) errs.new = "Minimum 8 characters.";
    if (newPwd !== confirmPwd) errs.confirm = "Passwords do not match.";
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSaving(true);
    const res = await authClient.changePassword({
      currentPassword: currentPwd,
      newPassword: newPwd,
    });
    if (res.error) {
      setErrors({ current: "Current password is incorrect." });
      setSaving(false);
      return;
    }

    await fetch("/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE",
        targetType: "admin",
        targetId: admin.id,
        details: `Changed password for ${admin.email}`,
      }),
    });

    setSaving(false);
    setCurrentPwd("");
    setNewPwd("");
    setConfirmPwd("");
    setErrors({});
    toast("Password changed!");
  }

  return (
    <div className="col" style={{ gap: 18 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Security</h3>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-3)" }}>
          Manage your password.
        </p>
      </div>

      <div className="col" style={{ gap: 14, maxWidth: 400 }}>
        <div className="field">
          <label>
            Current Password <span className="req">*</span>
          </label>
          <div className="input-with-icon">
            <Icon name="lock" size={16} />
            <input
              className={`input${errors.current ? " invalid" : ""}`}
              type={showCurrentPwd ? "text" : "password"}
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
            />
            <span
              className="tail"
              onClick={() => setShowCurrentPwd(!showCurrentPwd)}
              role="button"
            >
              <Icon name={showCurrentPwd ? "eyeOff" : "eye"} size={16} />
            </span>
          </div>
          {errors.current && <span className="err">{errors.current}</span>}
        </div>

        <div className="field">
          <label>
            New Password <span className="req">*</span>
          </label>
          <div className="input-with-icon">
            <Icon name="lock" size={16} />
            <input
              className={`input${errors.new ? " invalid" : ""}`}
              type={showNewPwd ? "text" : "password"}
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
            />
            <span
              className="tail"
              onClick={() => setShowNewPwd(!showNewPwd)}
              role="button"
            >
              <Icon name={showNewPwd ? "eyeOff" : "eye"} size={16} />
            </span>
          </div>
          {newPwd && (
            <div>
              <div className="progress" style={{ marginTop: 6 }}>
                <div
                  style={{
                    width: `${strength * 25}%`,
                    background: strengthColor,
                  }}
                />
              </div>
              <span
                style={{
                  fontSize: 11,
                  color: strengthColor,
                  marginTop: 3,
                  display: "block",
                }}
              >
                {strengthLabel}
              </span>
            </div>
          )}
          {errors.new && <span className="err">{errors.new}</span>}
        </div>

        <div className="field">
          <label>
            Confirm New Password <span className="req">*</span>
          </label>
          <div className="input-with-icon">
            <Icon name="lock" size={16} />
            <input
              className={`input${errors.confirm ? " invalid" : ""}`}
              type={showConfirmPwd ? "text" : "password"}
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
            />
            <span
              className="tail"
              onClick={() => setShowConfirmPwd(!showConfirmPwd)}
              role="button"
            >
              <Icon name={showConfirmPwd ? "eyeOff" : "eye"} size={16} />
            </span>
          </div>
          {errors.confirm && <span className="err">{errors.confirm}</span>}
        </div>

        <button
          className="btn primary"
          onClick={handleChangePwd}
          disabled={saving}
        >
          {saving ? "Changing…" : "Change Password"}
        </button>
      </div>
    </div>
  );
}
