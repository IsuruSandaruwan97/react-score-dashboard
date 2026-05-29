// Screen 2 — Dashboard Home

function Dashboard({ role, onNav, onOpenEvent }) {
  const { EVENTS, PLAYERS, ADMINS, AUDIT_LOG } = window.BBDATA;
  const [selEvent, setSelEvent] = React.useState("vesak-2026");
  const activeEvents = EVENTS.filter((e) => e.status === "active").length;

  const topPlayers = PLAYERS.filter((p) => p.event === selEvent)
    .map((p) => ({
      ...p,
      total: Object.values(p.scores || {}).reduce((s, v) => s + v, 0),
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);

  const recentEvents = EVENTS.slice(0, 4);
  const recentActivity = AUDIT_LOG.slice(0, 6);
  const onlineAdmins = ADMINS.filter((a) => a.online);

  return (
    <div className="col" style={{ gap: 18 }}>
      {/* Stat cards */}
      <div className="stat-grid">
        <div className="stat accent">
          <div className="lbl">Total Events</div>
          <div className="val">{EVENTS.length}</div>
          <div className="sub">+2 this month</div>
          <div className="ico">
            <Icon name="events" size={18} />
          </div>
        </div>
        <div className="stat">
          <div className="lbl">Active Events</div>
          <div className="val">{activeEvents}</div>
          <div className="sub">3 currently scoring</div>
          <div className="ico">
            <Icon name="flame" size={18} />
          </div>
        </div>
        <div className="stat">
          <div className="lbl">Total Players</div>
          <div className="val">254</div>
          <div className="sub">+45 this week</div>
          <div className="ico">
            <Icon name="players" size={18} />
          </div>
        </div>
        <div className="stat">
          <div className="lbl">
            {role === "super" ? "Total Admins" : "Active Sessions"}
          </div>
          <div className="val">{role === "super" ? ADMINS.length : 3}</div>
          <div className="sub">
            {role === "super"
              ? `${onlineAdmins.length} online now`
              : "Across 2 devices"}
          </div>
          <div className="ico">
            <Icon name="admins" size={18} />
          </div>
        </div>
      </div>

      {/* Hero + side stack */}
      <div className="bb-grid-2col">
        {/* Featured event hero */}
        <FeaturedEvent
          event={EVENTS[0]}
          onOpen={() => onOpenEvent(EVENTS[0].id)}
        />

        {/* Quick event cards stack (right column) */}
        <div className="col" style={{ gap: 10 }}>
          {EVENTS.slice(1, 4).map((ev) => (
            <QuickEventTile
              key={ev.id}
              event={ev}
              onOpen={() => onOpenEvent(ev.id)}
            />
          ))}
        </div>
      </div>

      {/* Two-column main: Left (recent events + activity) | Right (top players + online admins) */}
      <div className="bb-grid-2col">
        <div className="col" style={{ gap: 18 }}>
          {/* Recent Events */}
          <div className="bb-card flush">
            <div className="card-h" style={{ padding: "20px 22px 0" }}>
              <h3>Recent Events</h3>
              <a className="link" onClick={() => onNav("events")}>
                View All <Icon name="arrowR" size={14} />
              </a>
            </div>
            <div style={{ padding: "14px 22px 18px" }}>
              <table className="bb-table">
                <thead>
                  <tr>
                    <th>Event Name</th>
                    <th style={{ width: "80px" }}>Rounds</th>
                    <th style={{ width: "90px" }}>Players</th>
                    <th style={{ width: "110px" }}>Status</th>
                    <th style={{ width: "80px" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {recentEvents.map((e) => (
                    <tr key={e.id}>
                      <td>
                        <div className="row" style={{ gap: 12 }}>
                          <span
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 7,
                              background: e.color,
                              flexShrink: 0,
                              boxShadow: "inset 0 -4px 0 rgba(0,0,0,0.15)",
                            }}
                          />
                          <div style={{ minWidth: 0, lineHeight: 1.3 }}>
                            <div
                              style={{
                                fontWeight: 600,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {e.name}
                            </div>
                            <div
                              className="muted"
                              style={{ fontSize: 11, marginTop: 2 }}
                            >
                              {e.createdAt}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="muted">{e.rounds}</td>
                      <td className="muted">{e.players}</td>
                      <td>
                        <span
                          className={
                            "badge " +
                            (e.status === "active" ? "active" : "disabled")
                          }
                        >
                          {e.status === "active" && (
                            <span
                              className="pulse"
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: "50%",
                                background: "currentColor",
                              }}
                            />
                          )}
                          {e.status === "active" ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn xs"
                          onClick={() => onOpenEvent(e.id)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bb-card">
            <div className="card-h">
              <h3>Recent Activity</h3>
              <a className="link" onClick={() => onNav("audit")}>
                View Full Audit Log <Icon name="arrowR" size={14} />
              </a>
            </div>
            <div className="col" style={{ gap: 4 }}>
              {recentActivity.map((a) => (
                <div key={a.id} className="activity-row">
                  <div
                    className={"avatar " + adminColor(a.user)}
                    style={{ width: 34, height: 34, fontSize: 11 }}
                  >
                    {initials(a.user)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5 }}>
                      <b>{a.user}</b>{" "}
                      <span className="muted">{actionVerb(a.action)}</span>
                    </div>
                    <div
                      className="muted"
                      style={{
                        fontSize: 12,
                        marginTop: 2,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {a.detail.replace(/^[^—]+— /, "")}
                    </div>
                  </div>
                  <span className="action-tag-wrap" style={{ flexShrink: 0 }}>
                    <span className={"action-tag " + a.action}>{a.action}</span>
                  </span>
                  <div
                    className="muted"
                    style={{
                      fontSize: 11,
                      width: 80,
                      textAlign: "right",
                      flexShrink: 0,
                    }}
                  >
                    {a.relative}
                  </div>
                </div>
              ))}
            </div>
            <style>{`
              .activity-row {
                display: flex; align-items: center; gap: 12px;
                padding: 10px 6px;
                border-radius: 10px;
                transition: background 0.15s;
              }
              .activity-row:hover { background: rgba(255,255,255,0.02); }
            `}</style>
          </div>
        </div>

        <div className="col" style={{ gap: 18 }}>
          {/* Top Players */}
          <div className="bb-card">
            <div className="card-h">
              <h3>Top Players</h3>
              <BBSelect
                sm
                width={200}
                value={selEvent}
                onChange={setSelEvent}
                options={EVENTS.filter((e) => e.status === "active").map(
                  (e) => ({
                    value: e.id,
                    label:
                      e.name.length > 22 ? e.name.slice(0, 22) + "…" : e.name,
                    swatch: e.color,
                  }),
                )}
              />
            </div>
            <div className="col" style={{ gap: 8 }}>
              {topPlayers.map((p, i) => (
                <div key={p.id} className="top-player-row">
                  <div className={"rank rank-" + (i + 1)}>{i + 1}</div>
                  <div
                    className={
                      "avatar " +
                      ["coral", "voxel", "gold", "sky", "plum", "coral"][i]
                    }
                    style={{ width: 32, height: 32 }}
                  >
                    {p.ign.slice(0, 2).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{p.ign}</div>
                    <div className="muted" style={{ fontSize: 11 }}>
                      {p.name}
                    </div>
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 800 }}>{p.total}</div>
                </div>
              ))}
            </div>
            <style>{`
              .top-player-row { display: flex; align-items: center; gap: 12px; padding: 4px 0; }
              .rank {
                width: 26px; height: 26px; border-radius: 8px;
                display: grid; place-items: center;
                font-size: 12px; font-weight: 800;
                background: var(--surface-2); color: var(--text-3);
                flex-shrink: 0;
              }
              .rank-1 { background: linear-gradient(135deg, #f5b945, #c98a1c); color: #2d1518; }
              .rank-2 { background: linear-gradient(135deg, #c8c8c8, #999); color: #2d1518; }
              .rank-3 { background: linear-gradient(135deg, #cd7f32, #8b5a1e); color: white; }
            `}</style>
          </div>

          {/* Online Admins */}
          <div className="bb-card">
            <div className="card-h">
              <h3>Online Admins</h3>
              <span className="badge live">
                <span className="pulse" />
                {onlineAdmins.length} online
              </span>
            </div>
            <div className="col" style={{ gap: 8 }}>
              {ADMINS.slice(0, 6).map((a) => (
                <div key={a.id} className="online-admin-row">
                  <div style={{ position: "relative" }}>
                    <div
                      className={"avatar " + (a.color || "")}
                      style={{ width: 34, height: 34 }}
                    >
                      {a.avatar}
                    </div>
                    <span
                      className="dot"
                      style={{
                        position: "absolute",
                        bottom: -1,
                        right: -1,
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: a.online ? "var(--voxel)" : "#6b4a48",
                        border: "2px solid var(--surface)",
                      }}
                    />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>
                      {a.name}
                    </div>
                    <div className="muted" style={{ fontSize: 11 }}>
                      {a.inEvent ? (
                        <>
                          Scoring ·{" "}
                          <span style={{ color: "var(--coral)" }}>
                            {eventName(a.inEvent)}
                          </span>
                        </>
                      ) : a.online ? (
                        "Online"
                      ) : (
                        "Offline"
                      )}
                    </div>
                  </div>
                  {a.inEvent && (
                    <span className="badge live">
                      <span className="pulse" />
                      Live
                    </span>
                  )}
                </div>
              ))}
            </div>
            <style>{`
              .online-admin-row { display: flex; align-items: center; gap: 12px; padding: 4px 0; }
            `}</style>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeaturedEvent({ event, onOpen }) {
  return (
    <div className="featured-card">
      <div className="featured-bg" />
      <div className="featured-art">
        {/* voxel scene: floating cubes */}
        <div className="fa-cube fa-c1" />
        <div className="fa-cube fa-c2" />
        <div className="fa-cube fa-c3" />
        <div className="fa-cube fa-c4" />
        <div className="fa-cube fa-c5" />
        <div className="fa-trophy">
          <Icon name="trophy" size={140} stroke={1.2} />
        </div>
      </div>
      <div className="featured-content">
        <div className="row" style={{ gap: 8 }}>
          <span
            className="badge live"
            style={{ background: "white", color: "var(--coral)" }}
          >
            <Icon name="flame" size={12} /> Featured
          </span>
          <span className="featured-chip">
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: 4,
                background: "#2d1518",
                display: "grid",
                placeItems: "center",
                color: "white",
                fontSize: 8,
                fontWeight: 900,
              }}
            >
              M
            </span>
            Minecraft Java 1.20
          </span>
          <span className="featured-chip">
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: 4,
                background: "#1a1a2e",
                display: "grid",
                placeItems: "center",
                color: "var(--voxel)",
                fontSize: 9,
                fontWeight: 900,
              }}
            >
              ‹/›
            </span>
            Live Scoring
          </span>
        </div>
        <h2>{event.name}</h2>
        <p>
          {event.description} Five themed rounds spanning lantern builds, temple
          architecture, and finale showcase.
        </p>
        <div
          className="row featured-cta-row"
          style={{ gap: 12, alignItems: "center" }}
        >
          <div className="featured-reviewers">
            <div className="avatar coral">KS</div>
            <div className="avatar voxel">EQ</div>
            <div className="avatar gold">RR</div>
          </div>
          <button
            className="btn featured-meta-btn"
            style={{
              background: "white",
              color: "var(--coral)",
              borderColor: "transparent",
              whiteSpace: "nowrap",
            }}
          >
            <Icon name="star" size={14} /> 84 Players · 5 Rounds
          </button>
          <div className="spacer" />
          <button
            className="btn primary"
            style={{
              background: "white",
              color: "var(--coral)",
              whiteSpace: "nowrap",
            }}
            onClick={onOpen}
          >
            Open Event <Icon name="arrowR" size={14} />
          </button>
        </div>
      </div>

      <style>{`
        .featured-card {
          position: relative;
          background: linear-gradient(135deg, var(--coral) 0%, var(--coral-2) 100%);
          border-radius: var(--r-lg);
          overflow: hidden;
          color: white;
          min-height: 320px;
          padding: 26px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
        }
        .featured-bg {
          position: absolute; inset: 0;
          background:
            radial-gradient(circle at 85% 25%, rgba(255,200,80,0.45) 0%, transparent 35%),
            radial-gradient(circle at 15% 90%, rgba(107,206,77,0.3) 0%, transparent 45%);
          pointer-events: none;
        }
        .featured-art {
          position: absolute; top: 0; right: 0; bottom: 0; width: 50%;
          pointer-events: none;
          overflow: hidden;
        }
        .fa-cube {
          position: absolute;
          border-radius: 14px;
          box-shadow: 0 14px 28px -10px rgba(0,0,0,0.4), inset 0 -10px 0 rgba(0,0,0,0.1);
        }
        .fa-c1 { width: 80px; height: 80px; top: 18%; right: 38%; transform: rotate(-12deg); background: linear-gradient(135deg, #2d1518, #41201f); }
        .fa-c2 { width: 60px; height: 60px; top: 50%; right: 60%; transform: rotate(8deg); background: linear-gradient(135deg, #6bce4d, #3f9c2c); }
        .fa-c3 { width: 50px; height: 50px; top: 25%; right: 12%; transform: rotate(20deg); background: linear-gradient(135deg, #f5b945, #c98a1c); }
        .fa-c4 { width: 70px; height: 70px; top: 65%; right: 8%; transform: rotate(-6deg); background: linear-gradient(135deg, #fff, #fde2e0); }
        .fa-c5 { width: 40px; height: 40px; top: 12%; right: 60%; transform: rotate(30deg); background: linear-gradient(135deg, #b56bd4, #884ba0); }
        .fa-trophy {
          position: absolute;
          right: 20%; top: 28%;
          color: rgba(255,255,255,0.12);
          transform: rotate(-8deg);
        }
        .featured-content { position: relative; z-index: 2; max-width: 56%; }
        .featured-content h2 {
          font-size: 36px; font-weight: 800;
          letter-spacing: -0.02em; line-height: 1.05;
          margin: 14px 0 10px;
        }
        .featured-content p {
          font-size: 13.5px; line-height: 1.55;
          color: rgba(255,255,255,0.92);
          margin: 0 0 18px;
          max-width: 320px;
        }
        .featured-chip {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 4px 10px;
          border-radius: 999px;
          background: rgba(0,0,0,0.18);
          font-size: 11px; font-weight: 600;
          color: white;
        }
        .featured-reviewers { display: flex; }
        .featured-reviewers .avatar {
          width: 30px; height: 30px;
          margin-left: -8px;
          border: 2px solid var(--coral);
        }
        @media (max-width: 720px) {
          .featured-card { min-height: 260px; padding: 18px; }
          .featured-content { max-width: 100%; }
          .featured-content h2 { font-size: 22px; line-height: 1.1; overflow-wrap: break-word; }
          .featured-content p { font-size: 12.5px; }
          .featured-art { width: 100%; opacity: 0.32; }
          .featured-cta-row { flex-wrap: wrap; }
          .featured-meta-btn { display: none; }
          .featured-reviewers { margin-right: auto; }
          .featured-cta-row .spacer { display: none; }
        }
        .featured-reviewers .avatar:first-child { margin-left: 0; }
      `}</style>
    </div>
  );
}

function QuickEventTile({ event, onOpen }) {
  return (
    <div className="quick-tile" onClick={onOpen}>
      <div className="quick-tile-icon" style={{ background: event.color }}>
        <Icon name="cube" size={22} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>{event.name}</div>
        <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
          {event.rounds} rounds · {event.players} players ·{" "}
          {event.status === "active" ? "Active" : "Disabled"}
        </div>
      </div>
      <Icon name="chevR" size={18} />
      <style>{`
        .quick-tile {
          flex: 1;
          background: var(--surface);
          border-radius: var(--r-md);
          padding: 14px;
          display: flex; align-items: center; gap: 14px;
          cursor: pointer;
          transition: all 0.15s;
          border: 1px solid var(--border);
        }
        .quick-tile:hover { background: var(--surface-2); border-color: var(--border-strong); }
        .quick-tile-icon {
          width: 52px; height: 52px;
          border-radius: 14px;
          display: grid; place-items: center;
          color: white;
          box-shadow: inset 0 -6px 0 rgba(0,0,0,0.15);
          flex-shrink: 0;
        }
      `}</style>
    </div>
  );
}

function initials(name) {
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
function adminColor(name) {
  const colors = ["coral", "voxel", "gold", "sky", "plum"];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return colors[h % colors.length];
}
function actionVerb(a) {
  const verbs = {
    LOGIN: "logged in",
    LOGOUT: "logged out",
    CREATE: "created",
    UPDATE: "updated",
    DELETE: "deleted",
    ENABLE: "enabled",
    DISABLE: "disabled",
    UPLOAD: "uploaded",
    EXPORT: "exported",
  };
  return verbs[a] || a.toLowerCase();
}
function eventName(id) {
  const e = window.BBDATA.EVENTS.find((x) => x.id === id);
  return e ? e.name : id;
}

window.Dashboard = Dashboard;
window._bb_initials = initials;
window._bb_adminColor = adminColor;
window._bb_eventName = eventName;
