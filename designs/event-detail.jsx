// Screen 5 — Event Detail

function EventDetailScreen({ eventId, role, onBack, onToast }) {
  const { EVENTS, ROUNDS_BY_EVENT, PLAYERS, ADMINS } = window.BBDATA;
  const event = EVENTS.find((e) => e.id === eventId) || EVENTS[0];
  const rounds = ROUNDS_BY_EVENT[event.id] || ROUNDS_BY_EVENT["vesak-2026"];
  const players = PLAYERS.filter((p) => p.event === event.id);
  const [tab, setTab] = React.useState("overview");
  const [enabled, setEnabled] = React.useState(event.status === "active");
  const activeAdmins = ADMINS.filter((a) => a.online && a.inEvent === event.id);

  return (
    <div className="bb-grid-aside-r">
      <div className="col" style={{ gap: 18 }}>
        {/* Event header */}
        <div className="bb-card flush" style={{ overflow: "hidden" }}>
          <div
            className="event-header-banner"
            style={{ background: event.color }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            />
            <div
              className="event-cube"
              style={{
                width: 64,
                height: 64,
                top: 22,
                right: 80,
                background: "linear-gradient(135deg, #2d1518, #41201f)",
                transform: "rotate(-10deg)",
              }}
            />
            <div
              className="event-cube"
              style={{
                width: 48,
                height: 48,
                top: 50,
                right: 30,
                background:
                  "linear-gradient(135deg, rgba(255,255,255,0.95), rgba(255,255,255,0.7))",
                transform: "rotate(15deg)",
              }}
            />
            <div
              className="event-cube"
              style={{
                width: 34,
                height: 34,
                top: 18,
                right: 180,
                background: "linear-gradient(135deg, #6bce4d, #3f9c2c)",
                transform: "rotate(20deg)",
              }}
            />
            <button
              className="btn ghost sm"
              style={{
                position: "absolute",
                top: 16,
                left: 16,
                background: "rgba(0,0,0,0.3)",
                color: "white",
                borderColor: "transparent",
              }}
              onClick={onBack}
            >
              <Icon name="chevL" size={12} /> Events
            </button>
          </div>
          <div style={{ padding: "20px 24px 22px", position: "relative" }}>
            <div className="event-header-row">
              <div style={{ minWidth: 0 }}>
                <h2
                  style={{
                    margin: "0 0 6px",
                    fontSize: 24,
                    fontWeight: 800,
                    lineHeight: 1.15,
                  }}
                >
                  {event.name}
                </h2>
                <p
                  className="muted"
                  style={{ margin: "0 0 12px", fontSize: 13.5, maxWidth: 560 }}
                >
                  {event.description}
                </p>
                <div
                  className="row"
                  style={{
                    gap: 18,
                    fontSize: 12,
                    color: "var(--text-3)",
                    flexWrap: "wrap",
                  }}
                >
                  <span>
                    <Icon
                      name="calendar"
                      size={12}
                      style={{ verticalAlign: "middle", marginRight: 4 }}
                    />{" "}
                    Created {event.createdAt}
                  </span>
                  <span>
                    <Icon
                      name="admins"
                      size={12}
                      style={{ verticalAlign: "middle", marginRight: 4 }}
                    />{" "}
                    By {event.createdBy}
                  </span>
                  <span>
                    <Icon
                      name="scores"
                      size={12}
                      style={{ verticalAlign: "middle", marginRight: 4 }}
                    />{" "}
                    {event.rounds} rounds
                  </span>
                  <span>
                    <Icon
                      name="players"
                      size={12}
                      style={{ verticalAlign: "middle", marginRight: 4 }}
                    />{" "}
                    {event.players} players
                  </span>
                </div>
              </div>
              <div
                className="col event-header-actions"
                style={{ gap: 10, alignItems: "flex-end" }}
              >
                <span
                  className={"badge " + (enabled ? "active" : "disabled")}
                  style={{ fontSize: 12, padding: "5px 12px" }}
                >
                  {enabled ? "Active" : "Disabled"}
                </span>
                {role === "super" && (
                  <div className="row" style={{ gap: 8 }}>
                    <button className="btn ghost sm">
                      <Icon name="edit" size={12} /> Edit Event
                    </button>
                    <button
                      className={"btn sm " + (enabled ? "danger" : "voxel")}
                      onClick={() => {
                        setEnabled(!enabled);
                        onToast(enabled ? "Event disabled" : "Event enabled");
                      }}
                    >
                      {enabled ? (
                        <>
                          <Icon name="lock" size={12} /> Disable
                        </>
                      ) : (
                        <>
                          <Icon name="unlock" size={12} /> Enable
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
          <style>{`
            .event-header-banner {
              height: 120px; position: relative; overflow: hidden;
            }
            .event-cube {
              position: absolute;
              border-radius: 10px;
              box-shadow: 0 6px 14px -4px rgba(0,0,0,0.35), inset 0 -5px 0 rgba(0,0,0,0.18);
            }
            .event-header-row {
              display: grid;
              grid-template-columns: minmax(0, 1fr) auto;
              gap: 14px;
              align-items: flex-start;
            }
            @media (max-width: 720px) {
              .event-header-banner { height: 90px; }
              .event-header-row {
                grid-template-columns: minmax(0, 1fr);
                gap: 12px;
              }
              .event-header-row h2 {
                font-size: 19px !important;
                line-height: 1.15 !important;
                overflow-wrap: break-word;
              }
              .event-header-actions { align-items: flex-start !important; }
              .event-header-actions .row { flex-wrap: wrap; }
            }
          `}</style>
        </div>

        {/* Tabs */}
        <div className="bb-card">
          <div className="tabs">
            {["overview", "rounds", "players", "scores"].map((t) => (
              <div
                key={t}
                className={"tab " + (tab === t ? "active" : "")}
                onClick={() => setTab(t)}
              >
                {t[0].toUpperCase() + t.slice(1)}
                {t === "players" && (
                  <span
                    className="badge"
                    style={{ marginLeft: 8, padding: "1px 7px", fontSize: 10 }}
                  >
                    {players.length}
                  </span>
                )}
                {t === "rounds" && (
                  <span
                    className="badge"
                    style={{ marginLeft: 8, padding: "1px 7px", fontSize: 10 }}
                  >
                    {rounds.length}
                  </span>
                )}
              </div>
            ))}
          </div>

          {tab === "overview" && (
            <OverviewTab
              event={event}
              rounds={rounds}
              players={players}
              role={role}
            />
          )}
          {tab === "rounds" && (
            <RoundsTab rounds={rounds} role={role} onToast={onToast} />
          )}
          {tab === "players" && (
            <PlayersTab
              event={event}
              players={players}
              role={role}
              onToast={onToast}
            />
          )}
          {tab === "scores" && (
            <window.ScoreEntryScreen
              event={event}
              rounds={rounds}
              players={players}
              embedded={true}
              onToast={onToast}
            />
          )}
        </div>
      </div>

      {/* Right panel */}
      <div className="col" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h">
            <h3>Active in this Event</h3>
          </div>
          {activeAdmins.length === 0 ? (
            <div className="muted" style={{ fontSize: 13 }}>
              No admins scoring right now.
            </div>
          ) : (
            <div className="col" style={{ gap: 10 }}>
              {activeAdmins.map((a) => (
                <div key={a.id} className="row" style={{ gap: 10 }}>
                  <div style={{ position: "relative" }}>
                    <div
                      className={"avatar " + a.color}
                      style={{ width: 34, height: 34 }}
                    >
                      {a.avatar}
                    </div>
                    <span
                      style={{
                        position: "absolute",
                        bottom: -1,
                        right: -1,
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: "var(--voxel)",
                        border: "2px solid var(--surface)",
                      }}
                    />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>
                      {a.name}
                    </div>
                    <div className="muted" style={{ fontSize: 11 }}>
                      Scoring Round 2
                    </div>
                  </div>
                  <span className="badge live">
                    <span className="pulse" />
                    Live
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {role === "super" && (
          <div className="bb-card">
            <div className="card-h">
              <h3>Admin Actions</h3>
            </div>
            <div className="col" style={{ gap: 8 }}>
              <button
                className={"btn " + (enabled ? "danger" : "voxel")}
                style={{ width: "100%" }}
                onClick={() => {
                  setEnabled(!enabled);
                  onToast(enabled ? "Event disabled" : "Event enabled");
                }}
              >
                {enabled ? (
                  <>
                    <Icon name="lock" size={14} /> Disable Event
                  </>
                ) : (
                  <>
                    <Icon name="unlock" size={14} /> Enable Event
                  </>
                )}
              </button>
              <button
                className="btn"
                style={{ width: "100%" }}
                onClick={() => onToast("Exporting scores as Excel…")}
              >
                <Icon name="download" size={14} /> Export Scores
              </button>
              <button className="btn ghost" style={{ width: "100%" }}>
                <Icon name="edit" size={14} /> Edit Event
              </button>
            </div>
          </div>
        )}

        <div className="bb-card">
          <div className="card-h">
            <h3>Event Stats</h3>
          </div>
          <div className="col" style={{ gap: 12 }}>
            <Mini
              label="Highest Score"
              value={event.highestScore}
              color="gold"
            />
            <Mini label="Average Score" value={event.avgScore} color="sky" />
            <Mini
              label="Active Rounds"
              value={rounds.filter((r) => r.status === "active").length}
              color="voxel"
            />
            <Mini label="Total Players" value={event.players} color="coral" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Mini({ label, value, color }) {
  const colors = {
    gold: "var(--gold)",
    sky: "var(--sky)",
    voxel: "var(--voxel)",
    coral: "var(--coral)",
  };
  return (
    <div className="row" style={{ justifyContent: "space-between" }}>
      <span className="muted" style={{ fontSize: 12.5 }}>
        {label}
      </span>
      <b style={{ fontSize: 15, color: colors[color] }}>{value}</b>
    </div>
  );
}

function OverviewTab({ event, rounds, players, role }) {
  const top3 = players
    .map((p) => ({
      ...p,
      total: Object.values(p.scores || {}).reduce((s, v) => s + v, 0),
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 3);

  return (
    <div className="col" style={{ gap: 18 }}>
      <div>
        <h4
          style={{
            margin: "0 0 12px",
            fontSize: 14,
            fontWeight: 700,
            color: "var(--text-2)",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Rounds
        </h4>
        <div className="col" style={{ gap: 8 }}>
          {rounds.map((r, i) => (
            <div
              key={r.id}
              className="row"
              style={{
                gap: 14,
                padding: "12px 14px",
                background: "var(--surface-soft)",
                borderRadius: 12,
              }}
            >
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 7,
                  background: event.color,
                  color: "white",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                {i + 1}
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{r.name}</div>
                <div className="muted" style={{ fontSize: 11, marginTop: 1 }}>
                  {r.criteria.length} criteria · max{" "}
                  {r.criteria.reduce((s, c) => s + c.max, 0)} pts
                </div>
              </div>
              <span
                className={
                  "badge " + (r.status === "active" ? "active" : "disabled")
                }
              >
                {r.status === "active" ? "Active" : "Locked"}
              </span>
              {role === "super" && (
                <span
                  className={"toggle " + (r.status === "active" ? "on" : "")}
                />
              )}
              <a
                className="link"
                style={{
                  fontSize: 12,
                  color: "var(--coral)",
                  cursor: "pointer",
                }}
              >
                View Scores
              </a>
            </div>
          ))}
        </div>
      </div>

      <div className="divider" />

      <div
        style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 18 }}
      >
        <div>
          <h4
            style={{
              margin: "0 0 12px",
              fontSize: 14,
              fontWeight: 700,
              color: "var(--text-2)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            Top 3 Players
          </h4>
          <div className="col" style={{ gap: 10 }}>
            {top3.map((p, i) => (
              <div
                key={p.id}
                className="row"
                style={{
                  gap: 12,
                  padding: "10px 14px",
                  background: "var(--surface-soft)",
                  borderRadius: 12,
                }}
              >
                <div
                  className={"rank rank-" + (i + 1)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    display: "grid",
                    placeItems: "center",
                    fontSize: 12,
                    fontWeight: 800,
                    background:
                      i === 0
                        ? "linear-gradient(135deg, #f5b945, #c98a1c)"
                        : i === 1
                          ? "linear-gradient(135deg, #c8c8c8, #999)"
                          : "linear-gradient(135deg, #cd7f32, #8b5a1e)",
                    color: i === 2 ? "white" : "#2d1518",
                  }}
                >
                  {i + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{p.ign}</div>
                  <div className="muted" style={{ fontSize: 11 }}>
                    {p.name}
                  </div>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>{p.total}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4
            style={{
              margin: "0 0 12px",
              fontSize: 14,
              fontWeight: 700,
              color: "var(--text-2)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            Stats
          </h4>
          <div className="col" style={{ gap: 8 }}>
            <Stat2 label="Total Players" value={event.players} />
            <Stat2 label="Total Rounds" value={event.rounds} />
            <Stat2
              label="Active Rounds"
              value={rounds.filter((r) => r.status === "active").length}
            />
            <Stat2 label="Highest Score" value={event.highestScore} />
            <Stat2 label="Average Score" value={event.avgScore} />
          </div>
        </div>
      </div>
    </div>
  );
}
function Stat2({ label, value }) {
  return (
    <div
      className="row"
      style={{
        padding: "10px 14px",
        background: "var(--surface-soft)",
        borderRadius: 10,
        justifyContent: "space-between",
      }}
    >
      <span className="muted" style={{ fontSize: 12.5 }}>
        {label}
      </span>
      <b style={{ fontSize: 14 }}>{value}</b>
    </div>
  );
}

function RoundsTab({ rounds, role, onToast }) {
  const [expanded, setExpanded] = React.useState("r1");
  const [editing, setEditing] = React.useState(null);

  return (
    <div className="col" style={{ gap: 10 }}>
      {rounds.map((r) => (
        <div
          key={r.id}
          className="bb-card tight"
          style={{
            background: "var(--surface-soft)",
            padding: 0,
            overflow: "hidden",
          }}
        >
          <div
            className="row"
            style={{ padding: "14px 16px", cursor: "pointer", gap: 12 }}
            onClick={() => setExpanded(expanded === r.id ? null : r.id)}
          >
            <Icon name={expanded === r.id ? "chevD" : "chevR"} size={16} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{r.name}</div>
              <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                {r.criteria.length} criteria · max{" "}
                {r.criteria.reduce((s, c) => s + c.max, 0)} pts
              </div>
            </div>
            <span
              className={
                "badge " + (r.status === "active" ? "active" : "disabled")
              }
            >
              {r.status === "active" ? "Active" : "Disabled"}
            </span>
            {role === "super" && (
              <span
                className={"toggle " + (r.status === "active" ? "on" : "")}
                onClick={(e) => {
                  e.stopPropagation();
                  onToast(
                    "Round " + (r.status === "active" ? "disabled" : "enabled"),
                  );
                }}
              />
            )}
          </div>
          {expanded === r.id && (
            <div style={{ padding: "0 16px 16px" }}>
              <table className="bb-table" style={{ background: "transparent" }}>
                <thead>
                  <tr>
                    <th>Criterion Name</th>
                    <th style={{ width: 120 }}>Max Score</th>
                  </tr>
                </thead>
                <tbody>
                  {r.criteria.map((c, i) => (
                    <tr key={i}>
                      <td>{c.name}</td>
                      <td className="muted">{c.max}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {role === "super" && (
                <button
                  className="btn ghost sm"
                  style={{ marginTop: 10 }}
                  onClick={() => setEditing(r)}
                >
                  <Icon name="edit" size={12} /> Edit Criteria
                </button>
              )}
            </div>
          )}
        </div>
      ))}

      {editing && (
        <div className="modal-overlay" onClick={() => setEditing(null)}>
          <div className="modal lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-h">
              <h3>Edit Criteria — {editing.name}</h3>
              <span className="x" onClick={() => setEditing(null)}>
                <Icon name="x" />
              </span>
            </div>
            <div className="col" style={{ gap: 8 }}>
              {editing.criteria.map((c, i) => (
                <div key={i} className="row" style={{ gap: 8 }}>
                  <input
                    className="input"
                    style={{ flex: 1 }}
                    defaultValue={c.name}
                  />
                  <BBNumber
                    width={140}
                    value={c.max}
                    onChange={() => {}}
                    min={0}
                    max={500}
                  />
                  <button
                    className="btn ghost icon-only"
                    style={{ width: 38, height: 38 }}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </div>
              ))}
              <button
                className="btn ghost sm"
                style={{ alignSelf: "flex-start", marginTop: 4 }}
              >
                <Icon name="plus" size={12} /> Add Criterion
              </button>
            </div>
            <div className="modal-footer">
              <button className="btn ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  setEditing(null);
                  onToast("Criteria saved");
                }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PlayersTab({ event, players, role, onToast }) {
  const [q, setQ] = React.useState("");
  const [showAdd, setShowAdd] = React.useState(false);
  const [showBulk, setShowBulk] = React.useState(false);
  const [confirmDel, setConfirmDel] = React.useState(null);

  const filtered = players.filter(
    (p) =>
      !q ||
      p.name.toLowerCase().includes(q.toLowerCase()) ||
      p.ign.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="players-tab-controls">
        <div className="bb-search" style={{ flex: 1, padding: "9px 16px" }}>
          <Icon name="search" size={16} />
          <input
            placeholder="Search players in this event…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <button className="btn ghost" onClick={() => setShowBulk(true)}>
          <Icon name="upload" size={14} /> Bulk Upload
        </button>
        <button className="btn primary" onClick={() => setShowAdd(true)}>
          <Icon name="plus" size={14} /> Add Player
        </button>
        <style>{`
          .players-tab-controls { display: flex; gap: 10px; align-items: center; }
          @media (max-width: 720px) {
            .players-tab-controls { flex-wrap: wrap; }
            .players-tab-controls > .bb-search { flex: 1 1 100% !important; min-width: 0 !important; }
            .players-tab-controls > .btn { flex: 1 1 auto !important; }
          }
        `}</style>
      </div>

      <div className="bb-card flush">
        <table className="bb-table">
          <thead>
            <tr>
              <th style={{ width: 40 }}>#</th>
              <th>Full Name</th>
              <th>Email</th>
              <th>IGN</th>
              <th>Added By</th>
              <th>Added On</th>
              <th style={{ width: 80 }}></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p, i) => (
              <tr key={p.id}>
                <td className="muted mono">{String(i + 1).padStart(2, "0")}</td>
                <td>
                  <div className="row" style={{ gap: 10 }}>
                    <div
                      className={
                        "avatar " +
                        ["coral", "voxel", "gold", "sky", "plum"][i % 5]
                      }
                      style={{ width: 28, height: 28, fontSize: 11 }}
                    >
                      {p.name
                        .split(" ")
                        .map((w) => w[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                    <span>{p.name}</span>
                  </div>
                </td>
                <td className="muted">{p.email}</td>
                <td>
                  <span className="mono" style={{ color: "var(--coral)" }}>
                    {p.ign}
                  </span>
                </td>
                <td className="muted">{p.addedBy}</td>
                <td className="muted">{p.addedOn}</td>
                <td>
                  <div
                    className="row"
                    style={{ gap: 4, justifyContent: "flex-end" }}
                  >
                    <button
                      className="btn ghost icon-only"
                      style={{ width: 30, height: 30 }}
                    >
                      <Icon name="edit" size={12} />
                    </button>
                    {role === "super" && (
                      <button
                        className="btn ghost icon-only"
                        style={{ width: 30, height: 30, color: "var(--coral)" }}
                        onClick={() => setConfirmDel(p)}
                      >
                        <Icon name="trash" size={12} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  style={{ textAlign: "center", padding: 40 }}
                  className="muted"
                >
                  No players found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <span>
          Showing {filtered.length} of {players.length} players
        </span>
        <div className="pages">
          <span className="page disabled">
            <Icon name="chevL" size={14} />
          </span>
          <span className="page active">1</span>
          <span className="page">
            <Icon name="chevR" size={14} />
          </span>
        </div>
      </div>

      {showAdd && (
        <AddPlayerSlideover
          event={event}
          onClose={() => setShowAdd(false)}
          onSave={() => {
            setShowAdd(false);
            onToast("Player added");
          }}
        />
      )}
      {showBulk && (
        <BulkUploadModal
          event={event}
          onClose={() => setShowBulk(false)}
          onComplete={(n) => {
            setShowBulk(false);
            onToast(`${n} players uploaded successfully`);
          }}
        />
      )}
      {confirmDel && (
        <div className="modal-overlay" onClick={() => setConfirmDel(null)}>
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            style={{ width: 420 }}
          >
            <div className="modal-h">
              <h3>Delete player?</h3>
            </div>
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.5 }}>
              Are you sure you want to delete{" "}
              <b style={{ color: "var(--text)" }}>{confirmDel.name}</b> (
              {confirmDel.ign})? This will permanently remove their scores from
              this event.
            </p>
            <div className="modal-footer">
              <button className="btn ghost" onClick={() => setConfirmDel(null)}>
                Cancel
              </button>
              <button
                className="btn primary"
                style={{ background: "var(--coral)" }}
                onClick={() => {
                  setConfirmDel(null);
                  onToast("Player deleted", "error");
                }}
              >
                Delete Player
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AddPlayerSlideover({ event, onClose, onSave }) {
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    ign: "",
    discord: "",
  });
  const [errs, setErrs] = React.useState({});
  const submit = () => {
    const e = {};
    if (!form.name) e.name = "This field is required.";
    if (!form.email) e.email = "This field is required.";
    else if (!/\S+@\S+\.\S+/.test(form.email))
      e.email = "Please enter a valid email address.";
    if (!form.ign) e.ign = "This field is required.";
    setErrs(e);
    if (Object.keys(e).length === 0) onSave();
  };
  return (
    <>
      <div className="slideover-overlay" onClick={onClose} />
      <div className="slideover">
        <div className="slideover-h">
          <h3 style={{ margin: 0 }}>Add Player</h3>
          <span
            className="x muted"
            style={{ cursor: "pointer" }}
            onClick={onClose}
          >
            <Icon name="x" />
          </span>
        </div>
        <div className="slideover-body">
          <div className="muted" style={{ fontSize: 12, marginBottom: 16 }}>
            Adding to <b style={{ color: "var(--text)" }}>{event.name}</b>
          </div>
          <div className="col" style={{ gap: 14 }}>
            <div className="field">
              <label>
                Full Name <span className="req">*</span>
              </label>
              <input
                className={"input " + (errs.name ? "invalid" : "")}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Kasun Silva"
              />
              {errs.name && (
                <span className="err">
                  <Icon name="warning" size={11} /> {errs.name}
                </span>
              )}
            </div>
            <div className="field">
              <label>
                Email <span className="req">*</span>
              </label>
              <input
                className={"input " + (errs.email ? "invalid" : "")}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="kasun@example.com"
              />
              {errs.email && (
                <span className="err">
                  <Icon name="warning" size={11} /> {errs.email}
                </span>
              )}
            </div>
            <div className="field">
              <label>
                IGN (In-Game Name) <span className="req">*</span>
              </label>
              <input
                className={"input " + (errs.ign ? "invalid" : "")}
                value={form.ign}
                onChange={(e) => setForm({ ...form, ign: e.target.value })}
                placeholder="DiamondKing"
              />
              {errs.ign && (
                <span className="err">
                  <Icon name="warning" size={11} /> {errs.ign}
                </span>
              )}
            </div>
            <div className="field">
              <label>Discord Tag</label>
              <input
                className="input"
                value={form.discord}
                onChange={(e) => setForm({ ...form, discord: e.target.value })}
                placeholder="kasun#1234"
              />
            </div>
          </div>
        </div>
        <div className="slideover-footer">
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={submit}>
            <Icon name="plus" size={14} /> Add Player
          </button>
        </div>
      </div>
    </>
  );
}

function BulkUploadModal({ event, onClose, onComplete }) {
  const [stage, setStage] = React.useState("upload");
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-h">
          <h3>Bulk Upload Players — {event.name}</h3>
          <span className="x" onClick={onClose}>
            <Icon name="x" />
          </span>
        </div>

        {stage === "upload" && (
          <div className="col" style={{ gap: 16 }}>
            <div
              className="row"
              style={{
                justifyContent: "space-between",
                background: "var(--surface-soft)",
                padding: "14px 16px",
                borderRadius: 12,
              }}
            >
              <div className="row" style={{ gap: 12 }}>
                <div className="avatar voxel">
                  <Icon name="download" size={14} />
                </div>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>
                    Sample Excel template
                  </div>
                  <div className="muted" style={{ fontSize: 11.5 }}>
                    Columns match this event's configured player fields
                  </div>
                </div>
              </div>
              <button className="btn ghost sm">
                <Icon name="download" size={12} /> Download Sample
              </button>
            </div>

            <div
              style={{
                border: "2px dashed var(--border-strong)",
                borderRadius: 16,
                padding: 32,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  background: "var(--surface)",
                  display: "grid",
                  placeItems: "center",
                  margin: "0 auto 14px",
                }}
              >
                <Icon name="upload" size={22} />
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>
                Drop your file here
              </div>
              <div className="muted" style={{ fontSize: 12, marginBottom: 14 }}>
                .xlsx or .xls — Max 10MB
              </div>
              <button
                className="btn primary"
                onClick={() => setStage("preview")}
              >
                Choose File
              </button>
            </div>
          </div>
        )}

        {stage === "preview" && (
          <div className="col" style={{ gap: 14 }}>
            <div className="row" style={{ gap: 10 }}>
              <div
                className="row"
                style={{
                  gap: 10,
                  padding: "10px 14px",
                  background: "rgba(107,206,77,0.12)",
                  borderRadius: 10,
                  flex: 1,
                }}
              >
                <Icon
                  name="check"
                  size={16}
                  style={{ color: "var(--voxel)" }}
                />
                <span style={{ fontSize: 13 }}>
                  <b>43</b> valid rows
                </span>
              </div>
              <div
                className="row"
                style={{
                  gap: 10,
                  padding: "10px 14px",
                  background: "rgba(236,87,81,0.12)",
                  borderRadius: 10,
                  flex: 1,
                }}
              >
                <Icon
                  name="warning"
                  size={16}
                  style={{ color: "var(--coral)" }}
                />
                <span style={{ fontSize: 13 }}>
                  <b>2</b> rows with errors
                </span>
              </div>
            </div>

            <div
              className="bb-card flush"
              style={{ maxHeight: 280, overflow: "auto" }}
            >
              <table className="bb-table">
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>IGN</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="muted mono">1</td>
                    <td>Anjali Senanayake</td>
                    <td>anjali.s@gmail.com</td>
                    <td>QuartzCraft</td>
                    <td>
                      <span className="badge active">Valid</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="muted mono">2</td>
                    <td>Buddhika Rathnayake</td>
                    <td>buddhi.r@gmail.com</td>
                    <td>CopperBuddy</td>
                    <td>
                      <span className="badge active">Valid</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="muted mono">3</td>
                    <td>Iresh Karunaratne</td>
                    <td className="muted">—</td>
                    <td>LapisPrince</td>
                    <td>
                      <span className="badge live">Missing email</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="muted mono">4</td>
                    <td>Nethmi Wickramasinghe</td>
                    <td>nethmi.w@gmail.com</td>
                    <td>AmethystN</td>
                    <td>
                      <span className="badge active">Valid</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="muted mono">5</td>
                    <td>Sahan Bandara</td>
                    <td>not-an-email</td>
                    <td>NetherWolf</td>
                    <td>
                      <span className="badge live">Invalid email</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="modal-footer">
          {stage === "preview" && (
            <button className="btn ghost" onClick={() => setStage("upload")}>
              <Icon name="chevL" size={12} /> Back
            </button>
          )}
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          {stage === "preview" && (
            <button className="btn primary" onClick={() => onComplete(43)}>
              <Icon name="upload" size={14} /> Upload 43 Players
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

window.EventDetailScreen = EventDetailScreen;
window._bb_AddPlayerSlideover = AddPlayerSlideover;
window._bb_BulkUploadModal = BulkUploadModal;
