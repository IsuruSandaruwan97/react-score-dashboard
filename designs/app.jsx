// Main app: shell + router

// Theme system: each shell color brings its own harmonious accent + surface shades.
const THEMES = {
  "#2d1518": { name: "Maroon", accent: "#ec5751", accentDeep: "#c43e3a" },
  "#1a1a2e": { name: "Midnight", accent: "#a78bfa", accentDeep: "#7c3aed" },
  "#16213e": { name: "Navy", accent: "#3b82f6", accentDeep: "#1d4ed8" },
  "#0f3460": { name: "Ocean", accent: "#22d3ee", accentDeep: "#0891b2" },
  "#1b4332": { name: "Forest", accent: "#a3e635", accentDeep: "#65a30d" },
  "#3d1b1f": { name: "Wine", accent: "#f97316", accentDeep: "#c2410c" },
  "#4a1942": { name: "Plum", accent: "#ec4899", accentDeep: "#be185d" },
  "#1f1f1f": { name: "Slate", accent: "#f59e0b", accentDeep: "#d97706" },
};

// Lighten a hex toward white by amount [0..1]
function lighten(hex, amt) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const mix = (c) => Math.round(c + (255 - c) * amt);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}
function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function applyTheme(bgColor) {
  const theme = THEMES[bgColor] || THEMES["#2d1518"];
  const r = document.documentElement.style;
  r.setProperty("--shell", bgColor);
  r.setProperty("--shell-2", lighten(bgColor, 0.04));
  r.setProperty("--surface", lighten(bgColor, 0.07));
  r.setProperty("--surface-2", lighten(bgColor, 0.12));
  r.setProperty("--surface-3", lighten(bgColor, 0.18));
  r.setProperty("--surface-soft", lighten(bgColor, 0.03));
  r.setProperty("--coral", theme.accent);
  r.setProperty("--coral-2", lighten(theme.accent, 0.15));

  // Tint the outer page bg slightly toward the accent (warm pink for coral, pale lilac for plum, etc.)
  const a = hexToRgb(theme.accent);
  document.body.style.background = `
    radial-gradient(120% 80% at 20% 0%, rgba(${a.r},${a.g},${a.b},0.18) 0%, transparent 60%),
    radial-gradient(120% 80% at 90% 100%, rgba(${a.r},${a.g},${a.b},0.13) 0%, transparent 55%),
    rgb(${Math.round(245 - (255 - a.r) * 0.05)}, ${Math.round(240 - (255 - a.g) * 0.05)}, ${Math.round(238 - (255 - a.b) * 0.05)})
  `;
}

function App() {
  const [screen, setScreen] = React.useState("home");
  const [role, setRole] = React.useState("super");
  const [authed, setAuthed] = React.useState(true);
  const [eventId, setEventId] = React.useState("vesak-2026");
  const [query, setQuery] = React.useState("");
  const [toast, setToast] = React.useState(null);
  const [bgColor, setBgColor] = React.useState("#2d1518");

  React.useEffect(() => {
    applyTheme(bgColor);
  }, [bgColor]);

  const user = "Nimesh";

  const showToast = (msg, kind) => {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 2600);
  };

  const navigate = (id) => {
    if (id === "scores") {
      setScreen("score-entry");
    } else setScreen(id);
  };

  const titles = {
    home: "Dashboard",
    events: "Events",
    "event-detail": "Event Detail",
    "event-create": "Create Event",
    "score-entry": "Score Entry",
    players: "Players",
    admins: "Admin Management",
    audit: "Audit Log",
    settings: "Settings",
    profile: "My Profile",
  };

  // ===== Tweaks panel =====
  React.useEffect(() => {
    const handler = (e) => {
      if (e.data?.type === "__activate_edit_mode") setTweaksOpen(true);
      if (e.data?.type === "__deactivate_edit_mode") setTweaksOpen(false);
    };
    window.addEventListener("message", handler);
    window.parent.postMessage({ type: "__edit_mode_available" }, "*");
    return () => window.removeEventListener("message", handler);
  }, []);
  const [tweaksOpen, setTweaksOpen] = React.useState(false);

  if (!authed) {
    return (
      <>
        <LoginScreen onLogin={() => setAuthed(true)} />
        {tweaksOpen && (
          <TweaksPanel
            role={role}
            setRole={setRole}
            bgColor={bgColor}
            setBgColor={setBgColor}
            onClose={() => {
              setTweaksOpen(false);
              window.parent.postMessage({ type: "__edit_mode_dismissed" }, "*");
            }}
          />
        )}
      </>
    );
  }

  return (
    <div className="bb-page" style={{ background: "transparent" }}>
      <div className="bb-shell">
        <LeftNav
          active={screenToNav(screen)}
          onNav={(id) => navigate(id)}
          role={role}
          onLogout={() => setAuthed(false)}
          onProfile={() => setScreen("profile")}
        />

        <div className="bb-main">
          <TopBar
            title={titles[screen] || "Dashboard"}
            user={user}
            role={role}
            query={query}
            onQuery={setQuery}
          />

          <div data-screen-label={`${screenIdx(screen)} ${titles[screen]}`}>
            {screen === "home" && (
              <Dashboard
                role={role}
                onNav={setScreen}
                onOpenEvent={(id) => {
                  setEventId(id);
                  setScreen("event-detail");
                }}
              />
            )}
            {screen === "events" && (
              <EventsScreen
                role={role}
                onOpenEvent={(id) => {
                  setEventId(id);
                  setScreen("event-detail");
                }}
                onCreate={() => setScreen("event-create")}
              />
            )}
            {screen === "event-create" && (
              <EventCreateScreen
                onCancel={() => setScreen("events")}
                onComplete={(d) => {
                  setScreen("event-detail");
                  showToast('Event "' + d.name + '" created (Disabled)');
                }}
              />
            )}
            {screen === "event-detail" && (
              <EventDetailScreen
                eventId={eventId}
                role={role}
                onBack={() => setScreen("events")}
                onToast={showToast}
              />
            )}
            {screen === "score-entry" && (
              <ScoreEntryScreen onToast={showToast} />
            )}
            {screen === "players" && (
              <PlayersScreen role={role} onToast={showToast} />
            )}
            {screen === "admins" && role === "super" && (
              <AdminsScreen onToast={showToast} />
            )}
            {screen === "audit" && (
              <AuditScreen role={role} onToast={showToast} />
            )}
            {screen === "settings" && (
              <SettingsScreen
                role={role}
                onToast={showToast}
                bgColor={bgColor}
                setBgColor={setBgColor}
              />
            )}
            {screen === "profile" && (
              <ProfileScreen role={role} onToast={showToast} />
            )}
          </div>
        </div>

        <RightRail admins={window.BBDATA.ADMINS} />
      </div>

      {toast && (
        <div className={"toast " + (toast.kind === "error" ? "error" : "")}>
          <span className="dot" />
          <span>{toast.msg}</span>
        </div>
      )}

      {tweaksOpen && (
        <TweaksPanel
          role={role}
          setRole={setRole}
          bgColor={bgColor}
          setBgColor={setBgColor}
          authed={authed}
          setAuthed={setAuthed}
          screen={screen}
          setScreen={setScreen}
          onClose={() => {
            setTweaksOpen(false);
            window.parent.postMessage({ type: "__edit_mode_dismissed" }, "*");
          }}
        />
      )}
    </div>
  );
}

function screenToNav(s) {
  if (s === "event-detail" || s === "event-create") return "events";
  if (s === "score-entry") return "scores";
  if (s === "profile") return null;
  return s;
}
function screenIdx(s) {
  const map = {
    login: "01",
    home: "02",
    events: "03",
    "event-create": "04",
    "event-detail": "05",
    "score-entry": "06",
    players: "07",
    admins: "08",
    audit: "09",
    settings: "10",
    profile: "11",
  };
  return map[s] || "";
}

// ===== Tweaks panel =====
function TweaksPanel({
  role,
  setRole,
  bgColor,
  setBgColor,
  authed,
  setAuthed,
  screen,
  setScreen,
  onClose,
}) {
  const SCREENS = [
    { id: "login", label: "01 Login", auth: false },
    { id: "home", label: "02 Dashboard" },
    { id: "events", label: "03 Events List" },
    { id: "event-create", label: "04 Create Event" },
    { id: "event-detail", label: "05 Event Detail" },
    { id: "score-entry", label: "06 Score Entry" },
    { id: "players", label: "07 Players" },
    { id: "admins", label: "08 Admins" },
    { id: "audit", label: "09 Audit Log" },
    { id: "settings", label: "10 Settings" },
    { id: "profile", label: "11 Profile" },
  ];
  const COLORS = [
    "#2d1518",
    "#1a1a2e",
    "#16213e",
    "#0f3460",
    "#1b4332",
    "#3d1b1f",
    "#4a1942",
    "#1f1f1f",
  ];

  const goScreen = (id) => {
    if (id === "login") {
      setAuthed(false);
    } else {
      setAuthed(true);
      setScreen(id);
    }
  };

  return (
    <div className="tweaks-panel">
      <div className="tweaks-h">
        <h4>Tweaks</h4>
        <span
          className="x muted"
          style={{ cursor: "pointer" }}
          onClick={onClose}
        >
          <Icon name="x" size={14} />
        </span>
      </div>

      <div className="tweaks-section">
        <div className="tweaks-label">Screen</div>
        <BBSelect
          value={authed ? screen : "login"}
          onChange={goScreen}
          options={SCREENS.map((s) => ({ value: s.id, label: s.label }))}
        />
      </div>

      <div className="tweaks-section">
        <div className="tweaks-label">Role</div>
        <div
          className="row"
          style={{
            gap: 6,
            background: "var(--surface)",
            padding: 4,
            borderRadius: 10,
          }}
        >
          <button
            className={"chip " + (role === "super" ? "active" : "")}
            style={{ flex: 1, justifyContent: "center", border: 0 }}
            onClick={() => setRole("super")}
          >
            Super Admin
          </button>
          <button
            className={"chip " + (role === "admin" ? "active" : "")}
            style={{ flex: 1, justifyContent: "center", border: 0 }}
            onClick={() => setRole("admin")}
          >
            Admin
          </button>
        </div>
      </div>

      <div className="tweaks-section">
        <div className="tweaks-label">Shell Color</div>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          {COLORS.map((c) => (
            <span
              key={c}
              className={"swatch " + (bgColor === c ? "active" : "")}
              style={{ background: c, width: 30, height: 30 }}
              onClick={() => setBgColor(c)}
            />
          ))}
        </div>
      </div>

      <style>{`
        .tweaks-panel {
          position: fixed;
          bottom: 24px; right: 24px;
          width: 260px;
          background: #1a0a0c;
          border: 1px solid var(--border-strong);
          border-radius: 16px;
          padding: 16px;
          z-index: 300;
          box-shadow: 0 20px 40px -16px rgba(0,0,0,0.5);
        }
        .tweaks-h {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 14px;
        }
        .tweaks-h h4 { margin: 0; font-size: 14px; font-weight: 700; }
        .tweaks-section { margin-bottom: 12px; }
        .tweaks-section:last-child { margin-bottom: 0; }
        .tweaks-label {
          font-size: 10px; font-weight: 700;
          color: var(--text-3);
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin-bottom: 6px;
        }
      `}</style>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
