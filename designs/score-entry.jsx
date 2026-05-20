// Screen 6 — Score Entry (also rendered inside Event Detail "Scores" tab)

function ScoreEntryScreen({ event, rounds, players, embedded = false, onToast }) {
  const ALL_EVENTS = window.BBDATA.EVENTS;
  const ALL_ROUNDS = window.BBDATA.ROUNDS_BY_EVENT;
  const ALL_PLAYERS = window.BBDATA.PLAYERS;

  // Standalone (not embedded) version picks an event
  const [eventId, setEventId] = React.useState(event ? event.id : "vesak-2025");
  const ev = event || ALL_EVENTS.find(e => e.id === eventId) || ALL_EVENTS[0];
  const rds = rounds || ALL_ROUNDS[ev.id] || ALL_ROUNDS["vesak-2025"];
  const plr = players || ALL_PLAYERS.filter(p => p.event === ev.id);

  const [activeRound, setActiveRound] = React.useState(rds[0].id);
  const round = rds.find(r => r.id === activeRound) || rds[0];

  // Local editable scores
  const initialScores = {};
  plr.forEach(p => {
    initialScores[p.id] = {};
    round.criteria.forEach((c, i) => {
      // seed with deterministic values for demo
      initialScores[p.id][i] = ((p.id * 31 + i * 7) % (c.max - 40)) + 40;
    });
  });
  const [scores, setScores] = React.useState(initialScores);
  React.useEffect(() => {
    const init = {};
    plr.forEach(p => {
      init[p.id] = {};
      round.criteria.forEach((c, i) => {
        init[p.id][i] = ((p.id * 31 + i * 7) % (c.max - 40)) + 40;
      });
    });
    setScores(init);
  }, [activeRound]);

  const [editing, setEditing] = React.useState(null); // {playerId, criterionIdx}
  const [savingState, setSavingState] = React.useState("saved");
  const [recentFlash, setRecentFlash] = React.useState(null);

  // Locked cells (another admin is editing them)
  const lockedCells = {
    [`${plr[1]?.id}-1`]: "Asanka Perera",
    [`${plr[3]?.id}-0`]: "Sandali Munasinghe",
  };

  // Flash effect — simulate another admin saving
  React.useEffect(() => {
    const t = setTimeout(() => {
      if (plr[2]) setRecentFlash(`${plr[2].id}-2`);
      setTimeout(() => setRecentFlash(null), 1400);
    }, 2500);
    return () => clearTimeout(t);
  }, [activeRound]);

  const updateScore = (playerId, idx, val) => {
    const num = Math.max(0, Math.min(round.criteria[idx].max, Number(val) || 0));
    setScores(prev => ({...prev, [playerId]: {...prev[playerId], [idx]: num}}));
    setSavingState("saving");
    setTimeout(() => setSavingState("saved"), 600);
  };

  const ranked = [...plr].map(p => ({
    ...p,
    total: round.criteria.reduce((s, c, i) => s + (scores[p.id]?.[i] || 0), 0)
  })).sort((a,b) => b.total - a.total);

  return (
    <div className={embedded ? "" : "bb-grid-aside-r"}>
      <div className="col" style={{gap: 14}}>
        {!embedded && (
          <div className="row" style={{gap: 12, marginBottom: 4}}>
            <h2 style={{margin: 0, fontSize: 22, fontWeight: 800}}>{ev.name}</h2>
            <div className="spacer"/>
            <span className={"badge " + (savingState === "saved" ? "active" : "gold")}>
              {savingState === "saved" ? (<><Icon name="check" size={11}/> All changes saved</>) : (<><Icon name="refresh" size={11}/> Saving…</>)}
            </span>
          </div>
        )}

        {/* Round tabs */}
        <div className="row" style={{gap: 6, padding: 4, background: "var(--surface-soft)", borderRadius: 14, overflow: "auto"}}>
          {rds.map((r, i) => (
            <button key={r.id}
              className={"round-tab " + (activeRound === r.id ? "active" : "") + (r.status === "disabled" ? " locked" : "")}
              onClick={() => r.status === "active" && setActiveRound(r.id)}
              title={r.status === "disabled" ? "This round is not enabled yet" : ""}>
              <span style={{display: "flex", alignItems: "center", gap: 8}}>
                <span style={{width: 22, height: 22, borderRadius: 6, background: activeRound === r.id ? "rgba(255,255,255,0.2)" : "var(--surface-2)", display: "grid", placeItems: "center", fontSize: 10, fontWeight: 800}}>{i+1}</span>
                {r.name.replace(/^Round \d+ — /, "")}
                {r.status === "disabled" && <Icon name="lock" size={12}/>}
              </span>
            </button>
          ))}
          {embedded && (
            <span className={"badge " + (savingState === "saved" ? "active" : "gold")} style={{marginLeft: "auto", alignSelf: "center", marginRight: 8}}>
              {savingState === "saved" ? (<><Icon name="check" size={11}/> All changes saved</>) : (<><Icon name="refresh" size={11}/> Saving…</>)}
            </span>
          )}
        </div>

        {round.status === "disabled" ? (
          <div className="bb-card" style={{textAlign: "center", padding: 50}}>
            <div style={{margin: "0 auto 14px", width: 56, height: 56, borderRadius: 14, background: "var(--surface)", display: "grid", placeItems: "center"}}>
              <Icon name="lock" size={22}/>
            </div>
            <h3 style={{margin: "0 0 6px"}}>This round is not enabled</h3>
            <p className="muted" style={{margin: 0, fontSize: 13}}>Contact your Super Admin to enable it.</p>
          </div>
        ) : (
          <div className="bb-card flush">
            <table className="bb-table score-table">
              <thead>
                <tr>
                  <th style={{width: 60}}>Rank</th>
                  <th>Player</th>
                  {round.criteria.map((c, i) => (
                    <th key={i} style={{textAlign: "center"}}>{c.name}<br/><span style={{fontSize: 9, color: "var(--text-mute)"}}>/ {c.max}</span></th>
                  ))}
                  <th style={{textAlign: "center", color: "var(--coral)"}}>Total</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((p, i) => (
                  <tr key={p.id}>
                    <td>
                      <div className={"rank-cell " + (i < 3 ? "top-" + (i+1) : "")}>{i+1}</div>
                    </td>
                    <td>
                      <div className="row" style={{gap: 10}}>
                        <div className={"avatar " + ["coral","voxel","gold","sky","plum"][i%5]} style={{width: 30, height: 30, fontSize: 11}}>{p.ign.slice(0,2).toUpperCase()}</div>
                        <div>
                          <div style={{fontSize: 13, fontWeight: 600}}>{p.ign}</div>
                          <div className="muted" style={{fontSize: 11}}>{p.name}</div>
                        </div>
                      </div>
                    </td>
                    {round.criteria.map((c, j) => {
                      const cellKey = `${p.id}-${j}`;
                      const locked = lockedCells[cellKey];
                      const flashing = recentFlash === cellKey;
                      const isEditing = editing && editing.playerId === p.id && editing.idx === j;
                      const value = scores[p.id]?.[j];
                      return (
                        <td key={j} style={{textAlign: "center", padding: 8}}>
                          <ScoreCell
                            value={value}
                            max={c.max}
                            locked={locked}
                            flashing={flashing}
                            editing={isEditing}
                            onStartEdit={() => !locked && setEditing({playerId: p.id, idx: j})}
                            onSave={(val) => { updateScore(p.id, j, val); setEditing(null); }}
                            onCancel={() => setEditing(null)}
                          />
                        </td>
                      );
                    })}
                    <td style={{textAlign: "center", fontSize: 16, fontWeight: 800, color: i < 3 ? "var(--gold)" : "var(--text)"}}>{p.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {round.status === "active" && (
          <div className="pagination">
            <span>Showing {ranked.length} players</span>
            <div className="pages">
              <span className="page disabled"><Icon name="chevL" size={14}/></span>
              <span className="page active">1</span>
              <span className="page"><Icon name="chevR" size={14}/></span>
            </div>
          </div>
        )}
      </div>

      {/* Live scoreboard right panel — only show when standalone (not embedded) */}
      {!embedded && <LiveScoreboard event={ev} rounds={rds} activeRound={activeRound} ranked={ranked}/>}

      <style>{`
        .round-tab {
          padding: 9px 16px;
          border-radius: 10px;
          background: transparent;
          color: var(--text-2);
          font-size: 12.5px; font-weight: 600;
          white-space: nowrap;
          transition: all 0.15s;
        }
        .round-tab:hover:not(.locked) { background: var(--surface); color: var(--text); }
        .round-tab.active {
          background: var(--coral); color: white;
          box-shadow: 0 6px 14px -6px rgba(236,87,81,0.6);
        }
        .round-tab.locked { color: var(--text-mute); cursor: not-allowed; opacity: 0.6; }
        .rank-cell {
          width: 30px; height: 30px;
          border-radius: 8px;
          background: var(--surface-2); color: var(--text-2);
          display: grid; place-items: center;
          font-size: 12px; font-weight: 800;
        }
        .top-1 { background: linear-gradient(135deg, #f5b945, #c98a1c); color: #2d1518; }
        .top-2 { background: linear-gradient(135deg, #c8c8c8, #999); color: #2d1518; }
        .top-3 { background: linear-gradient(135deg, #cd7f32, #8b5a1e); color: white; }
        .score-table tbody td { padding: 10px 14px; }
      `}</style>
    </div>
  );
}

function ScoreCell({ value, max, locked, flashing, editing, onStartEdit, onSave, onCancel }) {
  const inputRef = React.useRef();
  React.useEffect(() => { if (editing && inputRef.current) inputRef.current.focus(); }, [editing]);

  if (locked) {
    return (
      <div className="score-cell locked" title={`${locked} is editing…`}>
        <Icon name="lock" size={12}/>
        <span style={{fontSize: 10, marginLeft: 4}}>{locked.split(" ")[0]}…</span>
      </div>
    );
  }

  if (editing) {
    return (
      <input ref={inputRef} className="input" type="number" min={0} max={max}
        defaultValue={value}
        onBlur={(e) => onSave(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") onSave(e.target.value); if (e.key === "Escape") onCancel(); }}
        style={{width: 70, padding: "6px 8px", textAlign: "center", fontSize: 13, fontWeight: 700, borderColor: "var(--coral)"}}
      />
    );
  }

  return (
    <div className={"score-cell " + (flashing ? "flash" : "")} onClick={onStartEdit}>
      {value == null ? <span className="muted">—</span> : value}
      <style>{`
        .score-cell {
          min-width: 50px;
          padding: 6px 10px;
          border-radius: 8px;
          background: rgba(255,255,255,0.03);
          color: var(--text);
          font-size: 13px; font-weight: 700;
          cursor: pointer;
          transition: all 0.15s;
          display: inline-flex; align-items: center; justify-content: center;
        }
        .score-cell:hover { background: var(--surface-2); }
        .score-cell.locked { background: rgba(245,185,69,0.12); color: var(--gold); cursor: not-allowed; }
        .score-cell.flash {
          animation: cell-flash 1.4s ease;
        }
        @keyframes cell-flash {
          0% { background: var(--voxel); color: #0e2a08; transform: scale(1.08); }
          100% { background: rgba(255,255,255,0.03); color: var(--text); transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

function LiveScoreboard({ event, rounds, activeRound, ranked }) {
  const N = 5; // settings.topPlayersCount
  return (
    <div className="bb-card" style={{position: "sticky", top: 0, height: "fit-content"}}>
      <div className="card-h">
        <h3>Top {N} Players</h3>
        <span className="badge live"><span className="pulse"/>Live</span>
      </div>
      <div className="col" style={{gap: 8}}>
        {ranked.slice(0, N).map((p, i) => (
          <div key={p.id} className="row" style={{gap: 12, padding: "8px 0"}}>
            <div className={"rank-cell " + (i < 3 ? "top-" + (i+1) : "")} style={{width: 30, height: 30, borderRadius: 8, display: "grid", placeItems: "center", fontSize: 12, fontWeight: 800,
              background: i===0 ? "linear-gradient(135deg, #f5b945, #c98a1c)" : i===1 ? "linear-gradient(135deg, #c8c8c8, #999)" : i===2 ? "linear-gradient(135deg, #cd7f32, #8b5a1e)" : "var(--surface-2)",
              color: i===2 ? "white" : i < 2 ? "#2d1518" : "var(--text-2)"
            }}>{i+1}</div>
            <div style={{flex: 1, minWidth: 0}}>
              <div style={{fontSize: 13, fontWeight: 600}}>{p.ign}</div>
              <div className="muted" style={{fontSize: 11}}>{p.name}</div>
            </div>
            <div style={{fontSize: 16, fontWeight: 800, color: i < 3 ? "var(--gold)" : "var(--text)"}}>{p.total}</div>
          </div>
        ))}
      </div>
      <div className="divider"/>
      <div className="muted" style={{fontSize: 11, textAlign: "center"}}>
        <span className="pulse" style={{display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "var(--voxel)", marginRight: 6, verticalAlign: "middle"}}/>
        Updates live as scores change
      </div>
    </div>
  );
}

window.ScoreEntryScreen = ScoreEntryScreen;
