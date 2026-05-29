"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { Icon } from "@/components/ui/icons";
import type { SiteConfig } from "@/types";

interface Props {
  siteConfig: SiteConfig | null;
  stats: { events: number; players: number; admins: number };
}

export function LoginClient({ siteConfig, stats }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isDisabled = searchParams.get("disabled") === "1";

  const siteName = siteConfig?.site_name ?? "BLOCKBOARD";
  const logoChar = siteConfig?.logo_char ?? "B";
  const logoUrl = siteConfig?.logo_url ?? null;
  const headline =
    siteConfig?.login_headline ?? "Score every block.\nCrown every champion.";
  const subtext =
    siteConfig?.login_subtext ??
    "The admin command center for your community's Minecraft tournaments. Multi-round scoring, real-time leaderboards, and audit-ready event records.";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill all fields.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await authClient.signIn.email({
        email,
        password,
        callbackURL: "/dashboard",
      });
      if (res.error) {
        setError("Invalid email or password. Please try again.");
      } else {
        await fetch("/api/auth-log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "LOGIN" }),
        }).catch(() => {});
        router.push("/dashboard");
      }
    } catch {
      setError("Invalid email or password. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    await authClient.signIn.social({
      provider: "google",
      callbackURL: "/dashboard",
    });
  }

  return (
    <div className="login-page">
      <div className="login-stage">
        {/* Left art panel */}
        <div className="login-art">
          <div className="login-art-bg" />
          <div className="login-art-grid" />
          <div className="vx vx-1" />
          <div className="vx vx-2" />
          <div className="vx vx-3" />
          <div className="vx vx-4" />
          <div className="login-art-content">
            <div className="login-logo">
              <div className="login-logo-mark">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={siteName}
                    style={{
                      width: 28,
                      height: 28,
                      objectFit: "contain",
                      display: "block",
                    }}
                  />
                ) : (
                  logoChar
                )}
              </div>
              <span className="login-logo-text">{siteName}</span>
            </div>
            <h2>
              {headline.split("\n").map((line, i, arr) => (
                <span key={i}>
                  {line}
                  {i < arr.length - 1 && <br />}
                </span>
              ))}
            </h2>
            <p>{subtext}</p>
            <div className="login-stats">
              <div>
                <b>{stats.events.toLocaleString()}</b>
                <span>Events run</span>
              </div>
              <div>
                <b>{stats.players.toLocaleString()}</b>
                <span>Players scored</span>
              </div>
              <div>
                <b>{stats.admins.toLocaleString()}</b>
                <span>Server admins</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right form panel */}
        <div className="login-form-wrap">
          <div className="login-form">
            <div className="login-form-head">
              <h1>Welcome back</h1>
              <p className="mute">Sign in to manage your events.</p>
            </div>
            {isDisabled && (
              <div className="login-err">
                <Icon name="warning" size={16} /> Your account has been
                disabled. Contact your Super Admin.
              </div>
            )}
            {error && !isDisabled && (
              <div className="login-err">
                <Icon name="warning" size={16} /> {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="col" style={{ gap: 14 }}>
              <div className="field">
                <label>Email address</label>
                <div className="input-with-icon">
                  <Icon name="search" size={16} />
                  <input
                    className="input"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="field">
                <div
                  className="row"
                  style={{
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 6,
                  }}
                >
                  <label style={{ margin: 0 }}>Password</label>
                  <Link
                    href="/forgot-password"
                    style={{
                      fontSize: 12,
                      color: "var(--coral)",
                      fontWeight: 600,
                    }}
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="input-with-icon">
                  <Icon name="lock" size={16} />
                  <input
                    className="input"
                    type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <span
                    className="tail"
                    onClick={() => setShowPwd(!showPwd)}
                    role="button"
                  >
                    <Icon name={showPwd ? "eyeOff" : "eye"} size={16} />
                  </span>
                </div>
              </div>

              <button
                type="submit"
                className="btn primary"
                style={{ padding: "13px 18px", marginTop: 6 }}
                disabled={loading}
              >
                {loading ? (
                  "Signing in…"
                ) : (
                  <>
                    <span>Sign In</span> <Icon name="arrowR" size={16} />
                  </>
                )}
              </button>
            </form>

            {/* <>
                <div className="login-divider">
                  <span>or continue with</span>
                </div>

                <button
                  className="btn ghost"
                  style={{ width: "100%", padding: "12px 18px" }}
                  onClick={handleGoogle}
                  type="button"
                >
                  <Icon name="google" size={16} /> Continue with Google
                </button>
              </> */}

            <p className="login-footer">
              Having trouble?{" "}
              <Link
                href="/forgot-password"
                style={{ color: "var(--coral)", fontWeight: 600 }}
              >
                Reset your password
              </Link>{" "}
              or contact your Super Admin.
            </p>
          </div>
        </div>
      </div>

      <style>{`
        .login-page { min-height: 100vh; padding: 28px; display: grid; place-items: center; }
        .login-stage { width: 100%; max-width: 1180px; min-height: calc(100vh - 56px); background: var(--shell); border-radius: var(--r-xl); box-shadow: var(--shadow-shell); display: grid; grid-template-columns: 1.1fr 1fr; overflow: hidden; }
        .login-art { position: relative; padding: 50px; background: linear-gradient(135deg, var(--coral) 0%, var(--coral-2) 100%); color: white; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; }
        .login-art-bg { position: absolute; inset: 0; background: radial-gradient(circle at 80% 20%, rgba(255,200,80,0.45) 0%, transparent 40%), radial-gradient(circle at 20% 90%, rgba(107,206,77,0.35) 0%, transparent 45%); pointer-events: none; }
        .login-art-grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px); background-size: 36px 36px; mask-image: radial-gradient(circle at 50% 50%, black 30%, transparent 80%); pointer-events: none; }
        .vx { position: absolute; width: 80px; height: 80px; border-radius: 16px; background: linear-gradient(135deg, #fde2e0, white); box-shadow: 0 20px 40px -10px rgba(0,0,0,0.35), inset 0 -16px 0 rgba(0,0,0,0.08); }
        .vx-1 { top: 18%; right: 12%; transform: rotate(-12deg); background: linear-gradient(135deg, #2d1518, #41201f); width: 110px; height: 110px; }
        .vx-2 { top: 55%; right: 22%; transform: rotate(8deg); width: 70px; height: 70px; background: linear-gradient(135deg, #6bce4d, #3f9c2c); }
        .vx-3 { top: 28%; right: 30%; transform: rotate(20deg); width: 50px; height: 50px; background: linear-gradient(135deg, #f5b945, #c98a1c); }
        .vx-4 { top: 68%; right: 5%; transform: rotate(-6deg); width: 60px; height: 60px; background: linear-gradient(135deg, #fff, #fde2e0); }
        .login-art-content { position: relative; z-index: 2; }
        .login-logo { display: flex; align-items: center; gap: 12px; margin-bottom: 80px; }
        .login-logo-mark { width: 38px; height: 38px; border-radius: 10px; background: white; color: var(--coral); display: grid; place-items: center; font-weight: 800; font-size: 18px; box-shadow: inset 0 -4px 0 rgba(0,0,0,0.08); overflow: hidden; }
        .login-logo-text { font-size: 18px; font-weight: 800; letter-spacing: 0.08em; }
        .login-art h2 { font-size: 38px; font-weight: 800; line-height: 1.1; letter-spacing: -0.02em; margin: 0 0 18px; max-width: 380px; }
        .login-art p { font-size: 14px; line-height: 1.55; color: rgba(255,255,255,0.88); max-width: 380px; margin: 0 0 32px; }
        .login-stats { display: flex; gap: 32px; padding-top: 22px; border-top: 1px solid rgba(255,255,255,0.18); }
        .login-stats div { display: flex; flex-direction: column; }
        .login-stats b { font-size: 22px; font-weight: 800; }
        .login-stats span { font-size: 12px; color: rgba(255,255,255,0.78); }
        .login-form-wrap { display: grid; place-items: center; padding: 40px; }
        .login-form { width: 100%; max-width: 380px; display: flex; flex-direction: column; gap: 18px; }
        .login-form-head h1 { font-size: 28px; font-weight: 800; margin: 0 0 6px; letter-spacing: -0.02em; }
        .login-form-head p { margin: 0; font-size: 14px; }
        .login-err { background: rgba(236,87,81,0.14); border: 1px solid rgba(236,87,81,0.3); color: var(--coral); padding: 10px 12px; border-radius: 10px; font-size: 13px; display: flex; align-items: center; gap: 8px; }
        .login-divider { position: relative; text-align: center; font-size: 12px; color: var(--text-3); margin: 6px 0; }
        .login-divider::before, .login-divider::after { content: ""; position: absolute; top: 50%; width: 35%; height: 1px; background: var(--border-strong); }
        .login-divider::before { left: 0; }
        .login-divider::after { right: 0; }
        .login-footer { font-size: 12px; color: var(--text-3); text-align: center; margin: 18px 0 0; }
        @media (max-width: 820px) {
          .login-page { padding: 0; }
          .login-stage { grid-template-columns: minmax(0, 1fr); min-height: 100vh; border-radius: 0; }
          .login-art { padding: 28px 24px 22px; min-height: 220px; }
          .login-logo { margin-bottom: 24px; }
          .login-art h2 { font-size: 24px; max-width: 100%; }
          .login-art p { display: none; }
          .login-stats { gap: 20px; padding-top: 14px; }
          .login-stats b { font-size: 18px; }
          .login-form-wrap { padding: 26px 22px 32px; }
          .login-form-head h1 { font-size: 24px; }
        }
      `}</style>
    </div>
  );
}
