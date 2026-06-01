"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/icons";
import styles from "./WinnersClient.module.css";

export type WinnerTheme = "default" | "vesak" | "awurudu" | "christmas";
type ConfettiShape = "square" | "petal" | "diamond" | "circle";

interface ThemeConfig {
  label: string;
  title: string;
  kicker: string;
  confetti: string[];
  confettiShape: ConfettiShape;
}

interface Winner {
  id: string;
  name: string;
  total: number;
}

type CustomStyle = CSSProperties & Record<`--${string}`, string | number>;

export const WINNER_THEMES: Record<WinnerTheme, ThemeConfig> = {
  default: {
    label: "Default",
    title: "Vesak Minecraft Event 2026",
    kicker: "Final Standings",
    confetti: ["#ec5751", "#f5b945", "#6bce4d", "#fde2e0", "#f57570"],
    confettiShape: "square",
  },
  vesak: {
    label: "Vesak",
    title: "Vesak Minecraft Event 2026",
    kicker: "Sadhaeha · Festival of Light",
    confetti: ["#f4c95d", "#f48ab0", "#ffffff", "#8fb6ff", "#ffd98a"],
    confettiShape: "petal",
  },
  awurudu: {
    label: "Awurudu",
    title: "Awurudu Build Showdown",
    kicker: "Suba Aluth Avuruddak · New Year",
    confetti: ["#ff8c1a", "#d62828", "#4c9a2a", "#ffd23f", "#fff0d0"],
    confettiShape: "diamond",
  },
  christmas: {
    label: "Christmas",
    title: "Christmas Build Bash 2026",
    kicker: "Season's Greetings · Festive Finale",
    confetti: ["#e63946", "#2a9d52", "#f5c451", "#ffffff", "#d8dde6"],
    confettiShape: "circle",
  },
};

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg,#ec5751,#b13b37)",
  "linear-gradient(135deg,#6bce4d,#3f9c2c)",
  "linear-gradient(135deg,#7ab8e6,#4a87bd)",
  "linear-gradient(135deg,#b56bd4,#884ba0)",
  "linear-gradient(135deg,#f5b945,#c98a1c)",
];

function initials(name: string) {
  return name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("");
}

function useCountUp(target: number, run: boolean, duration = 1100) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!run) {
      const reset = window.setTimeout(() => setValue(0), 0);
      return () => window.clearTimeout(reset);
    }

    let frame = 0;
    let start: number | undefined;
    let done = false;
    const finish = window.setTimeout(() => {
      if (!done) {
        done = true;
        window.cancelAnimationFrame(frame);
        setValue(target);
      }
    }, duration + 500);

    const tick = (time: number) => {
      start ??= time;
      const progress = Math.min(1, (time - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.round(target * eased));
      if (progress < 1) frame = window.requestAnimationFrame(tick);
      else done = true;
    };

    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(finish);
    };
  }, [duration, run, target]);

  return value;
}

function Confetti({
  fireKey,
  colors,
  shape,
  enabled,
}: {
  fireKey: number;
  colors: string[];
  shape: ConfettiShape;
  enabled: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!fireKey || !enabled || !ref.current) return undefined;

    const canvas = ref.current;
    const context = canvas.getContext("2d");
    if (!context) return undefined;

    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
    };
    resize();

    const parts = Array.from({ length: 160 }, () => ({
      x: window.innerWidth * (0.3 + Math.random() * 0.4),
      y: window.innerHeight * 0.42 + (Math.random() - 0.5) * 60,
      vx: (Math.random() - 0.5) * 13,
      vy: Math.random() * -15 - 5,
      gravity: 0.32 + Math.random() * 0.18,
      size: 6 + Math.random() * 8,
      rotation: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      color: colors[Math.floor(Math.random() * colors.length)] ?? colors[0],
      life: 0,
      max: 90 + Math.random() * 50,
    }));

    let frame = 0;
    const draw = () => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;

      parts.forEach((part) => {
        if (part.life > part.max) return;
        alive = true;
        part.life += 1;
        part.vy += part.gravity;
        part.x += part.vx;
        part.y += part.vy;
        part.vx *= 0.99;
        part.rotation += part.vr;

        const alpha = Math.max(0, 1 - part.life / part.max);
        const size = part.size * dpr;
        context.save();
        context.globalAlpha = alpha;
        context.translate(part.x * dpr, part.y * dpr);
        context.rotate(part.rotation);
        context.fillStyle = part.color;
        if (shape === "diamond") {
          context.beginPath();
          context.moveTo(0, -size);
          context.lineTo(size * 0.7, 0);
          context.lineTo(0, size);
          context.lineTo(-size * 0.7, 0);
          context.closePath();
          context.fill();
        } else if (shape === "petal") {
          context.beginPath();
          context.ellipse(0, 0, size * 0.45, size * 0.9, 0, 0, Math.PI * 2);
          context.fill();
        } else if (shape === "circle") {
          context.beginPath();
          context.arc(0, 0, size * 0.5, 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillRect(-size / 2, -size / 2, size, size * 0.7);
        }
        context.restore();
      });

      if (alive) frame = window.requestAnimationFrame(draw);
      else context.clearRect(0, 0, canvas.width, canvas.height);
    };

    draw();
    window.addEventListener("resize", resize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [colors, enabled, fireKey, shape]);

  return <canvas ref={ref} className={styles.confetti} />;
}

function PodiumCard({
  player,
  rank,
  show,
  gradientIndex,
  showPoints,
}: {
  player: Winner;
  rank: number;
  show: boolean;
  gradientIndex: number;
  showPoints: boolean;
}) {
  const score = useCountUp(player.total, show);

  return (
    <div
      className={`${styles.pcard} ${styles[`rank${rank}`]} ${show ? styles.show : ""}`}
    >
      {rank === 1 && (
        <span className={styles.crown}>
          <Icon name="trophy" size={40} />
        </span>
      )}
      <div className={styles.medal}>{rank}</div>
      <div
        className={styles.pavatar}
        style={{
          background: AVATAR_GRADIENTS[gradientIndex % AVATAR_GRADIENTS.length],
        }}
      >
        {initials(player.name)}
      </div>
      <div className={styles.pname}>{player.name}</div>
      {showPoints && (
        <div className={styles.pscore}>{score.toLocaleString()}</div>
      )}
      {showPoints && <div className={styles.pscoreLabel}>points</div>}
      <div className={styles.pbase}>#{rank}</div>
    </div>
  );
}

function RestRow({
  player,
  rank,
  show,
  gradientIndex,
  delay,
  showPoints,
}: {
  player: Winner;
  rank: number;
  show: boolean;
  gradientIndex: number;
  delay: number;
  showPoints: boolean;
}) {
  const score = useCountUp(player.total, show, 800);

  return (
    <div
      className={`${styles.rrow} ${show ? styles.show : ""}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      <div className={styles.rrank}>{rank}</div>
      <div className={styles.rmain}>
        <div
          className={styles.ravatar}
          style={{
            background:
              AVATAR_GRADIENTS[gradientIndex % AVATAR_GRADIENTS.length],
          }}
        >
          {initials(player.name)}
        </div>
        <div className={styles.rtext}>
          <div className={styles.rname}>{player.name}</div>
        </div>
      </div>
      {showPoints && (
        <div className={styles.rscore}>
          {score.toLocaleString()}
          <small>points</small>
        </div>
      )}
    </div>
  );
}

export function WinnersDecor({ theme }: { theme: WinnerTheme }) {
  return (
    <div className={styles.decor} aria-hidden="true">
      {theme === "default" && <DefaultDecor />}
      {theme === "vesak" && <VesakDecor />}
      {theme === "awurudu" && <AwuruduDecor />}
      {theme === "christmas" && <ChristmasDecor />}
    </div>
  );
}

function DefaultDecor() {
  const cubes = [
    { x: "8%", y: "18%", s: 64, c: "#ec5751", r: -12, d: 0 },
    { x: "86%", y: "12%", s: 48, c: "#6bce4d", r: 14, d: 1.5 },
    { x: "78%", y: "70%", s: 80, c: "#f5b945", r: -8, d: 0.8 },
    { x: "14%", y: "72%", s: 40, c: "#fde2e0", r: 20, d: 2.2 },
    { x: "50%", y: "3%", s: 26, c: "#f57570", r: 8, d: 1.1 },
    { x: "92%", y: "44%", s: 36, c: "#ec5751", r: -18, d: 1.8 },
  ];

  return (
    <>
      <div className={styles.defaultGrid} />
      {cubes.map((cube, index) => (
        <div
          key={index}
          className={styles.voxel}
          style={
            {
              left: cube.x,
              top: cube.y,
              width: cube.s,
              height: cube.s,
              transform: `rotate(${cube.r}deg)`,
              animationDelay: `${cube.d}s`,
              "--vc": cube.c,
            } as CustomStyle
          }
        />
      ))}
    </>
  );
}

function VesakDecor() {
  const lanterns = [
    { x: "9%", drop: 36, s: 84, c1: "#f9d978", c2: "#ef7aa8", d: 0 },
    { x: "24%", drop: 70, s: 64, c1: "#9ec5ff", c2: "#6f8fe6", d: 1.2 },
    { x: "40%", drop: 28, s: 72, c1: "#ffd98a", c2: "#f4a04f", d: 0.6 },
    { x: "60%", drop: 60, s: 60, c1: "#f7a8c8", c2: "#e1639a", d: 1.8 },
    { x: "76%", drop: 34, s: 78, c1: "#bff0c8", c2: "#6fcf97", d: 0.9 },
    { x: "90%", drop: 64, s: 56, c1: "#ffe6a0", c2: "#f3c14c", d: 2.1 },
  ];
  const bokeh = [
    { x: "16%", y: "60%", s: 8, d: 0 },
    { x: "30%", y: "78%", s: 5, d: 2 },
    { x: "48%", y: "66%", s: 10, d: 1 },
    { x: "66%", y: "82%", s: 6, d: 3 },
    { x: "82%", y: "58%", s: 9, d: 0.6 },
    { x: "90%", y: "74%", s: 5, d: 2.4 },
    { x: "10%", y: "84%", s: 7, d: 1.6 },
  ];

  return (
    <>
      <div className={styles.moon} />
      <div className={styles.vesakHaze} />
      {lanterns.map((lantern, index) => (
        <div
          key={index}
          className={styles.lanternWrap}
          style={
            {
              left: lantern.x,
              animationDelay: `${lantern.d}s`,
              "--drop": `${lantern.drop}px`,
            } as CustomStyle
          }
        >
          <span className={styles.lanternString} />
          <span
            className={styles.lantern}
            style={
              {
                width: lantern.s,
                height: lantern.s * 1.15,
                "--c1": lantern.c1,
                "--c2": lantern.c2,
              } as CustomStyle
            }
          />
          <span
            className={styles.tassel}
            style={{ "--c2": lantern.c2 } as CustomStyle}
          />
        </div>
      ))}
      <div className={`${styles.lotus} ${styles.lotusLeft}`}>{petals()}</div>
      <div className={`${styles.lotus} ${styles.lotusRight}`}>{petals()}</div>
      {bokeh.map((item, index) => (
        <span
          key={index}
          className={styles.bokeh}
          style={{
            left: item.x,
            top: item.y,
            width: item.s,
            height: item.s,
            animationDelay: `${item.d}s`,
          }}
        />
      ))}
      <div className={styles.lampLine}>
        {Array.from({ length: 9 }).map((_, index) => (
          <span
            key={index}
            className={styles.lamp}
            style={{ animationDelay: `${index * 0.27}s` }}
          />
        ))}
      </div>
    </>
  );
}

function petals() {
  return Array.from({ length: 8 }).map((_, index) => (
    <span
      key={index}
      className={styles.petal}
      style={{ transform: `rotate(${index * 45}deg) translateY(-50%)` }}
    />
  ));
}

function AwuruduDecor() {
  const flagColors = ["#d62828", "#ff8c1a", "#4c9a2a", "#ffd23f"];
  const sparks = [
    { x: "12%", y: "62%", d: 0 },
    { x: "28%", y: "80%", d: 1.4 },
    { x: "44%", y: "70%", d: 0.7 },
    { x: "60%", y: "84%", d: 2.1 },
    { x: "74%", y: "64%", d: 1.1 },
    { x: "88%", y: "78%", d: 0.4 },
    { x: "20%", y: "50%", d: 1.8 },
    { x: "82%", y: "52%", d: 2.6 },
  ];

  return (
    <>
      <div className={styles.awuruduSun} />
      <div className={styles.awuruduGlow} />
      <div className={styles.bunting}>
        {Array.from({ length: 22 }).map((_, index) => (
          <span
            key={index}
            className={styles.flag}
            style={
              {
                "--fc": flagColors[index % flagColors.length],
                animationDelay: `${index * 0.12}s`,
              } as CustomStyle
            }
          />
        ))}
      </div>
      <div className={`${styles.kolam} ${styles.kolamLeft}`}>
        <span className={styles.kolamDiamond} />
      </div>
      <div className={`${styles.kolam} ${styles.kolamRight}`}>
        <span className={styles.kolamDiamond} />
      </div>
      {sparks.map((spark, index) => (
        <span
          key={index}
          className={styles.spark}
          style={{ left: spark.x, top: spark.y, animationDelay: `${spark.d}s` }}
        />
      ))}
    </>
  );
}

function ChristmasDecor() {
  const bulbColors = ["#e63946", "#2a9d52", "#f5c451", "#5aa9e6", "#fff0d0"];
  const baubles = [
    { x: "12%", drop: 40, s: 56, c1: "#ef5a64", c2: "#b8202c", d: 0 },
    { x: "33%", drop: 72, s: 44, c1: "#f5cf6a", c2: "#c9971f", d: 1.4 },
    { x: "66%", drop: 64, s: 48, c1: "#46b86e", c2: "#1f7d44", d: 0.8 },
    { x: "86%", drop: 38, s: 52, c1: "#ef5a64", c2: "#b8202c", d: 2 },
  ];
  const snow = Array.from({ length: 38 }, (_, index) => ({
    x: (index * 2.63 + (index % 5) * 3) % 100,
    s: 3 + (index % 4) * 2,
    dur: 7 + (index % 6) * 1.6,
    delay: -(index % 9) * 1.2,
    drift: (index % 2 ? 1 : -1) * (14 + (index % 5) * 8),
    opacity: 0.5 + (index % 4) * 0.13,
  }));

  return (
    <>
      <div className={styles.skyGlow} />
      <div className={styles.star} />
      <div className={styles.lights}>
        {Array.from({ length: 24 }).map((_, index) => (
          <span
            key={index}
            className={styles.bulb}
            style={
              {
                "--bc": bulbColors[index % bulbColors.length],
                animationDelay: `${index * 0.18}s`,
              } as CustomStyle
            }
          />
        ))}
      </div>
      {baubles.map((bauble, index) => (
        <div
          key={index}
          className={styles.baubleWrap}
          style={
            {
              left: bauble.x,
              animationDelay: `${bauble.d}s`,
              "--drop": `${bauble.drop}px`,
            } as CustomStyle
          }
        >
          <span className={styles.xString} />
          <span className={styles.cap} />
          <span
            className={styles.bauble}
            style={
              {
                width: bauble.s,
                height: bauble.s,
                "--c1": bauble.c1,
                "--c2": bauble.c2,
              } as CustomStyle
            }
          />
        </div>
      ))}
      {snow.map((flake, index) => (
        <span
          key={index}
          className={styles.snow}
          style={
            {
              left: `${flake.x}%`,
              width: flake.s,
              height: flake.s,
              opacity: flake.opacity,
              animationDelay: `${flake.delay}s`,
              "--dur": `${flake.dur}s`,
              "--drift": `${flake.drift}px`,
            } as CustomStyle
          }
        />
      ))}
      <div className={styles.snowDrift} />
    </>
  );
}

function WinnersTweaks({
  theme,
  setTheme,
  count,
  setCount,
  confettiOn,
  setConfettiOn,
  showPoints,
  setShowPoints,
  onReplay,
  onSave,
  onClose,
  saving,
  maxCount,
}: {
  theme: WinnerTheme;
  setTheme: (theme: WinnerTheme) => void;
  count: number;
  setCount: (count: number) => void;
  confettiOn: boolean;
  setConfettiOn: (next: (current: boolean) => boolean) => void;
  showPoints: boolean;
  setShowPoints: (next: (current: boolean) => boolean) => void;
  onReplay: () => void;
  onSave: () => void;
  onClose: () => void;
  saving: boolean;
  maxCount: number;
}) {
  const themes = Object.entries(WINNER_THEMES) as Array<
    [WinnerTheme, ThemeConfig]
  >;

  return (
    <div className={styles.tweaks}>
      <h4>
        Tweaks
        <button
          type="button"
          className={styles.closeTweaks}
          onClick={onClose}
          aria-label="Close tweaks"
        >
          <Icon name="x" size={14} />
        </button>
      </h4>
      <div className={styles.tweakLabel}>Theme</div>
      <div className={styles.segmented}>
        {themes.map(([id, config]) => (
          <button
            key={id}
            type="button"
            className={theme === id ? styles.on : ""}
            onClick={() => setTheme(id)}
          >
            {config.label}
          </button>
        ))}
      </div>
      <div className={styles.tweakLabel}>Winners shown - {count}</div>
      <input
        className={styles.range}
        type="range"
        min="3"
        max={maxCount}
        step="1"
        value={count}
        onChange={(event) => setCount(Number(event.target.value))}
      />
      <div className={styles.tweakLabel}>Confetti</div>
      <div className={styles.tweakRow}>
        <span>Celebrate the reveal</span>
        <button
          type="button"
          aria-label="Toggle confetti"
          className={`${styles.toggle} ${confettiOn ? styles.on : ""}`}
          onClick={() => setConfettiOn((value) => !value)}
        />
      </div>
      <div className={styles.tweakLabel}>Points</div>
      <div className={styles.tweakRow}>
        <span>Show point totals</span>
        <button
          type="button"
          aria-label="Toggle points"
          className={`${styles.toggle} ${showPoints ? styles.on : ""}`}
          onClick={() => setShowPoints((value) => !value)}
        />
      </div>
      <div className={styles.tweakLabel}>Reveal</div>
      <button type="button" className={styles.tweakButton} onClick={onReplay}>
        <Icon name="refresh" size={14} />
        Replay animation
      </button>
      <button
        type="button"
        className={styles.tweakButton}
        onClick={onSave}
        disabled={saving}
        style={{
          marginTop: 8,
          width: "100%",
          justifyContent: "center",
          fontWeight: 600,
        }}
      >
        {saving ? "Saving…" : "Save"}
      </button>
    </div>
  );
}

interface Props {
  initialWinners: { id: string; name: string; total: number }[];
  initialTheme: WinnerTheme;
  initialCount: number;
  initialConfetti: boolean;
  initialShowPoints: boolean;
  eventName: string;
  siteName?: string;
}

export function WinnersClient({
  initialWinners,
  initialTheme,
  initialCount,
  initialConfetti,
  initialShowPoints,
  eventName,
  siteName = "",
}: Props) {
  const [theme, setTheme] = useState<WinnerTheme>(initialTheme);
  const [count, setCount] = useState(
    Math.min(initialCount, Math.max(3, initialWinners.length)),
  );
  const [confettiOn, setConfettiOn] = useState(initialConfetti);
  const [showPoints, setShowPoints] = useState(initialShowPoints);
  const [step, setStep] = useState(0);
  const [fireKey, setFireKey] = useState(0);
  const [replay, setReplay] = useState(0);
  const [tweaksOpen, setTweaksOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const config = WINNER_THEMES[theme];
  const winners = initialWinners.slice(0, count);
  const top3 = winners.slice(0, 3);
  const rest = winners.slice(3);
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(
    (winner): winner is Winner => Boolean(winner),
  );

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setStep(0), 0),
      window.setTimeout(() => setStep(1), 200),
      window.setTimeout(() => setStep(2), 650),
      window.setTimeout(() => setStep(3), 1050),
      window.setTimeout(() => setStep(4), 1500),
      window.setTimeout(() => setFireKey((key) => key + 1), 1650),
      window.setTimeout(() => setStep(5), 2150),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [count, replay, theme]);

  useEffect(() => {
    if (!confettiOn) return undefined;
    const id = window.setInterval(() => {
      setFireKey((key) => key + 1);
    }, 4500);
    return () => window.clearInterval(id);
  }, [confettiOn]);

  useEffect(() => {
    const handler = (event: MessageEvent<{ type?: string }>) => {
      if (event.data?.type === "__activate_edit_mode") setTweaksOpen(true);
      if (event.data?.type === "__deactivate_edit_mode") setTweaksOpen(false);
    };
    window.addEventListener("message", handler);
    window.parent.postMessage({ type: "__edit_mode_available" }, "*");
    return () => window.removeEventListener("message", handler);
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      await fetch("/api/site-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scoreboard_theme: theme,
          winners_count: count,
          winners_confetti: confettiOn,
          winners_show_points: showPoints,
        }),
      });
    } finally {
      setSaving(false);
    }
  }

  const visible = (rank: number) =>
    rank === 3 ? step >= 2 : rank === 2 ? step >= 3 : step >= 4;
  const gradientFor = (id: string) =>
    initialWinners.findIndex((w) => w.id === id);

  if (initialWinners.length === 0) {
    return (
      <main className={`${styles.stage} ${styles[theme]}`}>
        <WinnersDecor theme={theme} />
        <div className={styles.content}>
          <header className={`${styles.head} ${styles.headShow}`}>
            <span className={styles.kicker}>
              <span className={styles.kickerDot} />
              {config.kicker}
            </span>
            <h1 className={styles.title}>{eventName || config.title}</h1>
            <p className={styles.sub}>
              No results available yet. Configure a winners event in Settings.
            </p>
          </header>
        </div>
      </main>
    );
  }

  return (
    <main className={`${styles.stage} ${styles[theme]}`}>
      <WinnersDecor theme={theme} />
      <Confetti
        fireKey={fireKey}
        colors={config.confetti}
        shape={config.confettiShape}
        enabled={confettiOn}
      />

      <div className={styles.content}>
        <header
          className={`${styles.head} ${step >= 1 ? styles.headShow : ""}`}
        >
          <span className={styles.kicker}>
            <span className={styles.kickerDot} />
            {config.kicker}
          </span>
          <h1 className={styles.title}>{eventName || config.title}</h1>
          <p className={styles.sub}>
            Congratulations to our <b>top {winners.length}</b> builders
            {top3[0] ? ` · Champion ${top3[0].name}` : ""}
          </p>
        </header>

        <section className={styles.podium} aria-label="Top three winners">
          {podiumOrder.map((player) => {
            const rank = winners.indexOf(player) + 1;
            return (
              <PodiumCard
                key={player.id}
                player={player}
                rank={rank}
                show={visible(rank)}
                gradientIndex={gradientFor(player.id)}
                showPoints={showPoints}
              />
            );
          })}
        </section>

        {rest.length > 0 && (
          <section className={styles.rest} aria-label="Runners-up">
            <div className={styles.restHeading}>Runners-up</div>
            {rest.map((player, index) => (
              <RestRow
                key={player.id}
                player={player}
                rank={winners.indexOf(player) + 1}
                show={step >= 5}
                gradientIndex={gradientFor(player.id)}
                delay={index * 90}
                showPoints={showPoints}
              />
            ))}
          </section>
        )}

        <div className={styles.foot}>Scored by {siteName}</div>
      </div>

      {tweaksOpen && (
        <WinnersTweaks
          theme={theme}
          setTheme={setTheme}
          count={count}
          setCount={setCount}
          confettiOn={confettiOn}
          setConfettiOn={setConfettiOn}
          showPoints={showPoints}
          setShowPoints={setShowPoints}
          onReplay={() => setReplay((value) => value + 1)}
          onSave={handleSave}
          onClose={() => {
            setTweaksOpen(false);
            window.parent.postMessage({ type: "__edit_mode_dismissed" }, "*");
          }}
          saving={saving}
          maxCount={Math.max(3, initialWinners.length)}
        />
      )}
    </main>
  );
}
