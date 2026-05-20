// Screen 3 — Events List

function EventsScreen({ role, onOpenEvent, onCreate }) {
  const { EVENTS } = window.BBDATA;
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState("all");
  const [view, setView] = React.useState("grid");

  const filtered = EVENTS.filter(e => {
    if (status !== "all" && e.status !== status) return false;
    if (q && !e.name.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  const totalRounds = EVENTS.reduce((s,e) => s + e.rounds, 0);
  const totalPlayers = EVENTS.reduce((s,e) => s + e.players, 0);
  const active = EVENTS.filter(e => e.status === "active").length;
  const disabled = EVENTS.length - active;

  return (
    <div className="bb-grid-aside-r">
      <div className="col" style={{gap: 14}}>
        {/* Controls row */}
        <div className="events-controls">
          <div className="bb-search" style={{minWidth: 0, flex: 1, padding: "9px 16px"}}>
            <Icon name="search" size={16}/>
            <input placeholder="Search events…" value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <BBSelect width={160}
            value={status} onChange={setStatus}
            options={[
              {value: "all", label: "All Status"},
              {value: "active", label: "Active"},
              {value: "disabled", label: "Disabled"},
            ]}
          />
          <div className="row" style={{background: "var(--surface)", borderRadius: 11, padding: 3, border: "1px solid var(--border)"}}>
            <button className={"btn xs " + (view === "grid" ? "primary" : "ghost")} style={{borderColor:"transparent"}} onClick={() => setView("grid")}><Icon name="grid" size={14}/></button>
            <button className={"btn xs " + (view === "list" ? "primary" : "ghost")} style={{borderColor:"transparent"}} onClick={() => setView("list")}><Icon name="list" size={14}/></button>
          </div>
          {role === "super" && (
            <button className="btn primary events-create-btn" onClick={onCreate}>
              <Icon name="plus" size={16}/> Create Event
            </button>
          )}
          <style>{`
            .events-controls { display: flex; gap: 10px; align-items: center; }
            @media (max-width: 720px) {
              .events-controls { flex-wrap: wrap; }
              .events-controls > .bb-search { flex: 1 1 100% !important; min-width: 0 !important; }
              .events-controls > :not(.bb-search) { flex: 0 0 auto; }
              .events-create-btn { flex: 1 1 auto !important; }
            }
          `}</style>
        </div>

        {/* Cards */}
        {filtered.length === 0 ? (
          <div className="bb-card" style={{padding: 60, textAlign: "center"}}>
            <div style={{fontSize: 48, marginBottom: 14, opacity: 0.3}}>
              <Icon name="events" size={48}/>
            </div>
            <h3 style={{margin: "0 0 6px"}}>No events found</h3>
            <p className="muted" style={{margin: 0, fontSize: 13}}>Try adjusting your filters or create a new event to get started.</p>
            {role === "super" && (
              <button className="btn primary" style={{marginTop: 18}} onClick={onCreate}>
                <Icon name="plus" size={16}/> Create your first event
              </button>
            )}
          </div>
        ) : view === "grid" ? (
          <div className="bb-grid-cards-2">
            {filtered.map(e => (
              <EventCard key={e.id} event={e} role={role} onOpen={() => onOpenEvent(e.id)} />
            ))}
          </div>
        ) : (
          <div className="bb-card flush">
            <table className="bb-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Rounds</th>
                  <th>Players</th>
                  <th>Created</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(e => (
                  <tr key={e.id}>
                    <td>
                      <div className="row" style={{gap: 12}}>
                        <span style={{width: 30, height: 30, borderRadius: 8, background: e.color, boxShadow: "inset 0 -5px 0 rgba(0,0,0,0.15)"}}/>
                        <div>
                          <div style={{fontWeight: 600}}>{e.name}</div>
                          <div className="muted" style={{fontSize: 11, marginTop: 1}}>{e.description}</div>
                        </div>
                      </div>
                    </td>
                    <td className="muted">{e.rounds}</td>
                    <td className="muted">{e.players}</td>
                    <td className="muted">{e.createdAt}</td>
                    <td><span className={"badge " + (e.status === "active" ? "active" : "disabled")}>{e.status === "active" ? "Active" : "Disabled"}</span></td>
                    <td style={{textAlign: "right"}}><button className="btn xs" onClick={() => onOpenEvent(e.id)}>View Details</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="pagination">
          <span>Showing {filtered.length} of {EVENTS.length} events</span>
          <div className="pages">
            <span className="page disabled"><Icon name="chevL" size={14}/></span>
            <span className="page active">1</span>
            <span className="page">2</span>
            <span className="page">3</span>
            <span className="page"><Icon name="chevR" size={14}/></span>
          </div>
        </div>
      </div>

      {/* Right summary panel */}
      <div className="col" style={{gap: 14}}>
        <div className="bb-card">
          <div className="card-h"><h3>At a Glance</h3></div>
          <div className="col" style={{gap: 14}}>
            <SummaryRow label="Total Events" value={EVENTS.length} color="coral"/>
            <SummaryRow label="Active" value={active} color="voxel"/>
            <SummaryRow label="Disabled" value={disabled} color="dim"/>
            <div className="divider"/>
            <SummaryRow label="Total Rounds" value={totalRounds} color="gold"/>
            <SummaryRow label="Total Players" value={totalPlayers} color="sky"/>
          </div>
        </div>

        <div className="bb-card">
          <div className="card-h"><h3>Quick Tip</h3></div>
          <div className="row" style={{gap: 12, alignItems: "flex-start"}}>
            <div className="avatar coral" style={{width: 36, height: 36}}>
              <Icon name="info" size={16}/>
            </div>
            <div style={{fontSize: 12.5, color: "var(--text-2)", lineHeight: 1.5}}>
              Events are created in <b>DISABLED</b> state by default. Use the toggle on each card to make an event scoreable.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EventCard({ event, role, onOpen }) {
  const [enabled, setEnabled] = React.useState(event.status === "active");
  return (
    <div className="event-card">
      <div className="event-banner" style={{background: event.color}}>
        <div className="event-banner-pattern"/>
        <div className="event-cube event-cube-1"/>
        <div className="event-cube event-cube-2"/>
        <div className="event-cube event-cube-3"/>
        <span className={"badge " + (enabled ? "active" : "disabled")} style={{position: "absolute", top: 12, right: 12, background: enabled ? "rgba(0,0,0,0.25)" : "rgba(0,0,0,0.25)", color: "white"}}>
          {enabled ? "Active" : "Disabled"}
        </span>
      </div>
      <div style={{padding: 16}}>
        <h4 style={{margin: "0 0 4px", fontSize: 16, fontWeight: 700}}>{event.name}</h4>
        <p className="muted" style={{margin: "0 0 14px", fontSize: 12, lineHeight: 1.5, height: 36, overflow: "hidden"}}>{event.description}</p>
        <div className="row" style={{gap: 16, marginBottom: 14, paddingBottom: 14, borderBottom: "1px solid var(--border)"}}>
          <Metric icon="scores" label="Rounds" value={event.rounds}/>
          <Metric icon="players" label="Players" value={event.players}/>
          <Metric icon="calendar" label="Created" value={event.createdAt.slice(5)}/>
        </div>
        <div className="row">
          {role === "super" && (
            <div className="row" style={{gap: 8, fontSize: 12, color: "var(--text-2)"}}>
              <span className={"toggle " + (enabled ? "on" : "")} onClick={() => setEnabled(!enabled)}/>
              <span>{enabled ? "Enabled" : "Disabled"}</span>
            </div>
          )}
          <div className="spacer"/>
          <button className="btn sm" onClick={onOpen}>View Details <Icon name="arrowR" size={12}/></button>
        </div>
      </div>
      <style>{`
        .event-card {
          background: var(--surface);
          border-radius: var(--r-md);
          overflow: hidden;
          border: 1px solid var(--border);
          transition: all 0.18s;
        }
        .event-card:hover { border-color: var(--border-strong); transform: translateY(-1px); }
        .event-banner {
          height: 110px;
          position: relative;
          overflow: hidden;
        }
        .event-banner-pattern {
          position: absolute; inset: 0;
          background-image:
            linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px);
          background-size: 20px 20px;
        }
        .event-cube {
          position: absolute;
          border-radius: 8px;
          box-shadow: 0 6px 14px -4px rgba(0,0,0,0.35), inset 0 -4px 0 rgba(0,0,0,0.15);
        }
        .event-cube-1 { width: 42px; height: 42px; top: 28px; right: 26px; background: linear-gradient(135deg, rgba(255,255,255,0.95), rgba(255,255,255,0.7)); transform: rotate(-10deg); }
        .event-cube-2 { width: 30px; height: 30px; top: 60px; right: 70px; background: linear-gradient(135deg, rgba(0,0,0,0.4), rgba(0,0,0,0.6)); transform: rotate(15deg); }
        .event-cube-3 { width: 24px; height: 24px; top: 18px; right: 80px; background: linear-gradient(135deg, #f5b945, #c98a1c); transform: rotate(8deg); }
      `}</style>
    </div>
  );
}

function Metric({ icon, label, value }) {
  return (
    <div style={{display: "flex", alignItems: "center", gap: 7, fontSize: 12, color: "var(--text-2)"}}>
      <Icon name={icon} size={14}/>
      <span><b style={{color: "var(--text)"}}>{value}</b> {label}</span>
    </div>
  );
}

function SummaryRow({ label, value, color }) {
  const colorMap = { coral: "var(--coral)", voxel: "var(--voxel)", gold: "var(--gold)", sky: "var(--sky)", dim: "var(--text-3)" };
  return (
    <div className="row" style={{justifyContent: "space-between"}}>
      <span style={{display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: "var(--text-2)"}}>
        <span style={{width: 8, height: 8, borderRadius: 2, background: colorMap[color] || "var(--text-3)"}}/>
        {label}
      </span>
      <b style={{fontSize: 18, fontWeight: 800}}>{value}</b>
    </div>
  );
}

window.EventsScreen = EventsScreen;
window._bb_Metric = Metric;
window._bb_SummaryRow = SummaryRow;
