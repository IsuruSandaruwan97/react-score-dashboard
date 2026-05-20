// Screen 7 — Players (Global)

function PlayersScreen({ role, onToast }) {
  const { PLAYERS, EVENTS } = window.BBDATA;
  const [q, setQ] = React.useState("");
  const [eventFilter, setEventFilter] = React.useState("all");
  const [sortKey, setSortKey] = React.useState("addedOn");
  const [sortDir, setSortDir] = React.useState("desc");
  const [showSelectEvent, setShowSelectEvent] = React.useState(false);
  const [selectedEvent, setSelectedEvent] = React.useState(null);
  const [confirmDel, setConfirmDel] = React.useState(null);

  let filtered = PLAYERS.filter(p => {
    if (eventFilter !== "all" && p.event !== eventFilter) return false;
    if (q) {
      const qq = q.toLowerCase();
      return p.name.toLowerCase().includes(qq) || p.email.toLowerCase().includes(qq) || p.ign.toLowerCase().includes(qq);
    }
    return true;
  });

  const sort = (key) => {
    if (sortKey === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("asc"); }
  };

  filtered = [...filtered].sort((a,b) => {
    const va = a[sortKey], vb = b[sortKey];
    return (sortDir === "asc" ? 1 : -1) * (va > vb ? 1 : va < vb ? -1 : 0);
  });

  const eventName = (id) => EVENTS.find(e => e.id === id)?.name || id;
  const eventColor = (id) => EVENTS.find(e => e.id === id)?.color || "#888";

  return (
    <div className="bb-grid-aside-r">
      <div className="col" style={{gap: 14}}>
        <div className="players-controls">
          <div className="bb-search" style={{flex: 1, padding: "9px 16px"}}>
            <Icon name="search" size={16}/>
            <input placeholder="Search by name, email, or IGN…" value={q} onChange={e => setQ(e.target.value)}/>
          </div>
          <BBSelect width={240}
            value={eventFilter} onChange={setEventFilter}
            options={[{value: "all", label: "All Events"}, ...EVENTS.map(e => ({value: e.id, label: e.name, swatch: e.color}))]}
          />
          {role === "super" && <button className="btn ghost"><Icon name="download" size={14}/> Export CSV</button>}
          <button className="btn primary" onClick={() => setShowSelectEvent(true)}><Icon name="plus" size={14}/> Add Player</button>
          <style>{`
            .players-controls { display: flex; gap: 10px; align-items: center; }
            @media (max-width: 720px) {
              .players-controls { flex-wrap: wrap; }
              .players-controls > .bb-search { flex: 1 1 100% !important; min-width: 0 !important; }
              .players-controls > .bbsel { flex: 1 1 100% !important; }
              .players-controls > .bbsel > .bbsel-trigger { width: 100% !important; }
              .players-controls > .btn { flex: 1 1 auto !important; }
            }
          `}</style>
        </div>

        <div className="bb-card flush">
          <table className="bb-table">
            <thead>
              <tr>
                <th style={{width: 40}}>#</th>
                <SortableTh label="Full Name" k="name" sortKey={sortKey} sortDir={sortDir} onSort={sort}/>
                <SortableTh label="Email" k="email" sortKey={sortKey} sortDir={sortDir} onSort={sort} className="hide-mobile"/>
                <SortableTh label="IGN" k="ign" sortKey={sortKey} sortDir={sortDir} onSort={sort}/>
                <SortableTh label="Event" k="event" sortKey={sortKey} sortDir={sortDir} onSort={sort} className="hide-mobile"/>
                <SortableTh label="Added By" k="addedBy" sortKey={sortKey} sortDir={sortDir} onSort={sort} className="hide-mobile"/>
                <SortableTh label="Added On" k="addedOn" sortKey={sortKey} sortDir={sortDir} onSort={sort} className="hide-mobile"/>
                <th style={{width: 80}}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, i) => (
                <tr key={p.id}>
                  <td className="muted mono">{String(i+1).padStart(2,"0")}</td>
                  <td>
                    <div className="row" style={{gap: 10}}>
                      <div className={"avatar " + ["coral","voxel","gold","sky","plum"][i%5]} style={{width: 28, height: 28, fontSize: 11}}>{p.name.split(" ").map(w=>w[0]).slice(0,2).join("")}</div>
                      <span>{p.name}</span>
                    </div>
                  </td>
                  <td className="muted hide-mobile">{p.email}</td>
                  <td><span className="mono" style={{color: "var(--coral)"}}>{p.ign}</span></td>
                  <td className="hide-mobile">
                    <span className="row" style={{gap: 7, display: "inline-flex"}}>
                      <span style={{width: 12, height: 12, borderRadius: 3, background: eventColor(p.event)}}/>
                      <span style={{fontSize: 12.5}}>{eventName(p.event)}</span>
                    </span>
                  </td>
                  <td className="muted hide-mobile">{p.addedBy}</td>
                  <td className="muted hide-mobile">{p.addedOn}</td>
                  <td>
                    <div className="row" style={{gap: 4, justifyContent: "flex-end"}}>
                      <button className="btn ghost icon-only" style={{width: 30, height: 30}}><Icon name="edit" size={12}/></button>
                      {role === "super" && (
                        <button className="btn ghost icon-only" style={{width: 30, height: 30, color: "var(--coral)"}} onClick={() => setConfirmDel(p)}><Icon name="trash" size={12}/></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span>Showing {filtered.length} of {PLAYERS.length} players</span>
          <div className="pages">
            <span className="page disabled"><Icon name="chevL" size={14}/></span>
            <span className="page active">1</span>
            <span className="page">2</span>
            <span className="page"><Icon name="chevR" size={14}/></span>
          </div>
        </div>
      </div>

      <div className="col" style={{gap: 14}}>
        <div className="bb-card">
          <div className="card-h"><h3>Player Stats</h3></div>
          <div style={{textAlign: "center", padding: "10px 0 16px"}}>
            <div style={{fontSize: 40, fontWeight: 800, letterSpacing: "-0.02em"}}>{PLAYERS.length}</div>
            <div className="muted" style={{fontSize: 12}}>Total players across all events</div>
          </div>
          <div className="divider"/>
          <div className="col" style={{gap: 10}}>
            {EVENTS.map(e => {
              const count = PLAYERS.filter(p => p.event === e.id).length;
              return (
                <div key={e.id} className="row" style={{justifyContent: "space-between"}}>
                  <span className="row" style={{gap: 8, fontSize: 12, color: "var(--text-2)"}}>
                    <span style={{width: 10, height: 10, borderRadius: 3, background: e.color}}/>
                    {e.name.length > 22 ? e.name.slice(0,22)+"…" : e.name}
                  </span>
                  <b style={{fontSize: 13}}>{count}</b>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {showSelectEvent && (
        <div className="modal-overlay" onClick={() => setShowSelectEvent(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{width: 480}}>
            <div className="modal-h">
              <h3>Which event is this player for?</h3>
              <span className="x" onClick={() => setShowSelectEvent(false)}><Icon name="x"/></span>
            </div>
            <div className="col" style={{gap: 8}}>
              {EVENTS.filter(e => e.status === "active").map(e => (
                <label key={e.id} className="row" style={{gap: 12, padding: 12, background: selectedEvent === e.id ? "var(--surface-2)" : "var(--surface-soft)", borderRadius: 12, cursor: "pointer", border: "1px solid " + (selectedEvent === e.id ? "var(--coral)" : "transparent")}}>
                  <input type="radio" name="ev" checked={selectedEvent === e.id} onChange={() => setSelectedEvent(e.id)} style={{accentColor: "var(--coral)"}}/>
                  <span style={{width: 24, height: 24, borderRadius: 6, background: e.color}}/>
                  <div>
                    <div style={{fontSize: 13.5, fontWeight: 600}}>{e.name}</div>
                    <div className="muted" style={{fontSize: 11}}>{e.players} players · {e.rounds} rounds</div>
                  </div>
                </label>
              ))}
            </div>
            <div className="modal-footer">
              <button className="btn ghost" onClick={() => setShowSelectEvent(false)}>Cancel</button>
              <button className="btn primary" disabled={!selectedEvent} onClick={() => {
                setShowSelectEvent(false);
                // would open slideover here — for demo, just toast
                onToast("Opening Add Player form…");
              }}>Continue <Icon name="arrowR" size={14}/></button>
            </div>
          </div>
        </div>
      )}

      {confirmDel && (
        <div className="modal-overlay" onClick={() => setConfirmDel(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{width: 420}}>
            <div className="modal-h"><h3>Delete player?</h3></div>
            <p className="muted" style={{fontSize: 13, lineHeight: 1.5}}>Are you sure you want to delete <b style={{color: "var(--text)"}}>{confirmDel.name}</b>?</p>
            <div className="modal-footer">
              <button className="btn ghost" onClick={() => setConfirmDel(null)}>Cancel</button>
              <button className="btn primary" style={{background: "var(--coral)"}} onClick={() => {setConfirmDel(null); onToast("Player deleted", "error");}}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SortableTh({ label, k, sortKey, sortDir, onSort, className = "" }) {
  const active = sortKey === k;
  return (
    <th onClick={() => onSort(k)} style={{cursor: "pointer", userSelect: "none"}} className={className}>
      <span className="row" style={{gap: 4, display: "inline-flex"}}>
        {label}
        <Icon name={active ? (sortDir === "asc" ? "chevU" : "chevD") : "chevD"} size={11} style={{opacity: active ? 1 : 0.3}}/>
      </span>
    </th>
  );
}

window.PlayersScreen = PlayersScreen;
window._bb_SortableTh = SortableTh;
