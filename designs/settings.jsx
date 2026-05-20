// Screen 10 — Settings

function SettingsScreen({ role, onToast, bgColor, setBgColor }) {
  const { PRESET_COLORS, SESSIONS } = window.BBDATA;
  const [section, setSection] = React.useState(role === "super" ? "appearance" : "scoreboard");

  const [topN, setTopN] = React.useState(5);
  const [scoreTitle, setScoreTitle] = React.useState("Top Players");

  const SECTIONS = [
    ...(role === "super" ? [{ id: "appearance", label: "Appearance", icon: "sparkle", desc: "Theme & colors" }] : []),
    { id: "scoreboard", label: "Scoreboard", icon: "scores", desc: "Live panel options" },
    { id: "account",    label: "Account",    icon: "admins", desc: "Personal info" },
    { id: "security",   label: "Security",   icon: "lock",   desc: "Password & sessions" },
  ];

  return (
    <div className="bb-grid-aside-l">
      {/* Section nav */}
      <div className="bb-card tight" style={{padding: 10, height: "fit-content"}}>
        <div className="col" style={{gap: 4}}>
          {SECTIONS.map(s => (
            <button key={s.id}
              className={"settings-nav " + (section === s.id ? "active" : "")}
              onClick={() => setSection(s.id)}>
              <Icon name={s.icon} size={16}/>
              <div style={{textAlign: "left"}}>
                <div style={{fontSize: 13, fontWeight: 600}}>{s.label}</div>
                <div className="muted" style={{fontSize: 11}}>{s.desc}</div>
              </div>
            </button>
          ))}
        </div>
        <style>{`
          .settings-nav {
            display: flex; align-items: center; gap: 12px;
            padding: 11px 12px;
            border-radius: 11px;
            color: var(--text-2);
            transition: all 0.15s;
            text-align: left;
          }
          .settings-nav:hover { background: var(--surface-2); }
          .settings-nav.active { background: var(--coral); color: white; }
          .settings-nav.active .muted { color: rgba(255,255,255,0.8); }
        `}</style>
      </div>

      <div className="bb-card">
        {section === "appearance" && (
          <AppearanceSection bgColor={bgColor} setBgColor={setBgColor} onSave={() => onToast("Appearance saved")}/>
        )}
        {section === "scoreboard" && (
          <ScoreboardSection topN={topN} setTopN={setTopN} title={scoreTitle} setTitle={setScoreTitle} onSave={() => onToast("Scoreboard settings saved")}/>
        )}
        {section === "account" && (
          <AccountSection onSave={() => onToast("Account updated")}/>
        )}
        {section === "security" && (
          <SecuritySection onSave={() => onToast("Password updated")} onRevoke={(n) => onToast(n ? `Session revoked` : "All other sessions revoked")}/>
        )}
      </div>
    </div>
  );
}

function AppearanceSection({ bgColor, setBgColor, onSave }) {
  const { PRESET_COLORS } = window.BBDATA;
  return (
    <div className="col" style={{gap: 18}}>
      <div>
        <h3 style={{margin: 0, fontSize: 18, fontWeight: 700}}>Appearance</h3>
        <p className="muted" style={{margin: "4px 0 0", fontSize: 13}}>Customize the look of your BLOCKBOARD instance.</p>
      </div>

      <div className="field" style={{maxWidth: 400}}>
        <label>Background Color</label>
        <div className="row" style={{gap: 8, marginBottom: 10, flexWrap: "wrap"}}>
          {PRESET_COLORS.map(c => (
            <span key={c} className={"swatch " + (bgColor === c ? "active" : "")} style={{background: c}} onClick={() => setBgColor(c)}/>
          ))}
        </div>
        <div className="row" style={{gap: 10}}>
          <span className="swatch" style={{background: bgColor, cursor: "default", border: "2px solid var(--border-strong)"}}/>
          <input className="input mono" value={bgColor} onChange={e => setBgColor(e.target.value)} style={{maxWidth: 160}}/>
        </div>
      </div>

      <div className="field">
        <label>Live Preview</label>
        <div style={{borderRadius: 18, overflow: "hidden", border: "1px solid var(--border)"}}>
          <div style={{background: bgColor, padding: 30, minHeight: 180, display: "flex", flexDirection: "column", justifyContent: "flex-end", position: "relative"}}>
            <div style={{position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)", backgroundSize: "20px 20px"}}/>
            <div style={{position: "relative"}}>
              <div style={{fontSize: 11, color: "rgba(255,255,255,0.6)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 4}}>Preview</div>
              <div style={{fontSize: 20, fontWeight: 800, color: "white"}}>This is how your dashboard background will look.</div>
              <div style={{display: "flex", gap: 8, marginTop: 12}}>
                <span style={{padding: "6px 12px", background: "rgba(255,255,255,0.08)", borderRadius: 8, fontSize: 12, color: "white"}}>Sample card</span>
                <span style={{padding: "6px 12px", background: "var(--coral)", borderRadius: 8, fontSize: 12, color: "white"}}>Active state</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <button className="btn primary" onClick={onSave}><Icon name="check" size={14}/> Save Appearance</button>
      </div>
    </div>
  );
}

function ScoreboardSection({ topN, setTopN, title, setTitle, onSave }) {
  return (
    <div className="col" style={{gap: 18}}>
      <div>
        <h3 style={{margin: 0, fontSize: 18, fontWeight: 700}}>Scoreboard</h3>
        <p className="muted" style={{margin: "4px 0 0", fontSize: 13}}>Configure how the live scoreboard panel appears.</p>
      </div>

      <div className="field" style={{maxWidth: 200}}>
        <label>Top Players Count</label>
        <BBNumber value={topN} onChange={setTopN} min={1} max={20}/>
        <span className="helper">Number of top players shown in the live scoreboard panel (1–20).</span>
      </div>

      <div className="field" style={{maxWidth: 420}}>
        <label>Scoreboard Title</label>
        <input className="input" value={title} onChange={e => setTitle(e.target.value)}/>
        <span className="helper">Label shown above the live scoreboard panel.</span>
      </div>

      {/* Preview */}
      <div className="field" style={{maxWidth: 320}}>
        <label>Preview</label>
        <div className="bb-card tight" style={{background: "var(--surface-soft)"}}>
          <div className="row" style={{marginBottom: 12}}>
            <h3 style={{margin: 0, fontSize: 15}}>{title} {topN > 0 && <span className="muted">(Top {topN})</span>}</h3>
            <div className="spacer"/>
            <span className="badge live"><span className="pulse"/>Live</span>
          </div>
          <div className="col" style={{gap: 6}}>
            {[...Array(Math.min(topN, 5))].map((_,i) => (
              <div key={i} className="row" style={{padding: "6px 0"}}>
                <div style={{width: 22, height: 22, borderRadius: 6, background: i<3 ? ["#f5b945","#c8c8c8","#cd7f32"][i] : "var(--surface-2)", display: "grid", placeItems: "center", fontSize: 10, fontWeight: 800, color: i===2 ? "white" : "#2d1518", marginRight: 8}}>{i+1}</div>
                <span style={{flex: 1, fontSize: 12}}>Player {i+1}</span>
                <b style={{fontSize: 13}}>{500 - i*30}</b>
              </div>
            ))}
            {topN > 5 && <div className="muted" style={{fontSize: 11, padding: "4px 0"}}>+ {topN - 5} more…</div>}
          </div>
        </div>
      </div>

      <div>
        <button className="btn primary" onClick={onSave}><Icon name="check" size={14}/> Save Scoreboard Settings</button>
      </div>
    </div>
  );
}

function AccountSection({ onSave }) {
  const [name, setName] = React.useState("Nimesh Fernando");
  const [email, setEmail] = React.useState("nimesh.f@blockboard.lk");
  return (
    <div className="col" style={{gap: 18}}>
      <div>
        <h3 style={{margin: 0, fontSize: 18, fontWeight: 700}}>Account</h3>
        <p className="muted" style={{margin: "4px 0 0", fontSize: 13}}>Update your personal information.</p>
      </div>

      <div className="row" style={{gap: 20, alignItems: "flex-start"}}>
        <div className="col" style={{gap: 8, alignItems: "center"}}>
          <div className="avatar coral xl" style={{width: 96, height: 96}}>NF</div>
          <button className="btn ghost sm"><Icon name="camera" size={12}/> Upload Photo</button>
          <a className="muted" style={{fontSize: 11, cursor: "pointer"}}>Remove</a>
          <span className="muted" style={{fontSize: 10, textAlign: "center"}}>JPG or PNG<br/>max 2MB</span>
        </div>

        <div className="col" style={{gap: 14, flex: 1, maxWidth: 480}}>
          <div className="field">
            <label>Full Name</label>
            <input className="input" value={name} onChange={e => setName(e.target.value)}/>
          </div>
          <div className="field">
            <label>Email Address</label>
            <input className="input" value={email} onChange={e => setEmail(e.target.value)}/>
            <span className="helper">Changing your email will require re-verification.</span>
          </div>
        </div>
      </div>

      <div>
        <button className="btn primary" onClick={onSave}><Icon name="check" size={14}/> Save Account Info</button>
      </div>
    </div>
  );
}

function SecuritySection({ onSave, onRevoke }) {
  const { SESSIONS } = window.BBDATA;
  const [current, setCurrent] = React.useState("");
  const [next, setNext] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [show, setShow] = React.useState(false);

  const strength = passwordStrength(next);

  return (
    <div className="col" style={{gap: 22}}>
      <div>
        <h3 style={{margin: 0, fontSize: 18, fontWeight: 700}}>Security</h3>
        <p className="muted" style={{margin: "4px 0 0", fontSize: 13}}>Manage your password and active sessions.</p>
      </div>

      <div>
        <h4 style={{margin: "0 0 14px", fontSize: 12, fontWeight: 700, color: "var(--text-2)", textTransform: "uppercase", letterSpacing: "0.06em"}}>Change Password</h4>
        <div className="col" style={{gap: 14, maxWidth: 480}}>
          <div className="field">
            <label>Current Password</label>
            <div className="input-with-icon">
              <Icon name="lock" size={16}/>
              <input className="input" type={show ? "text" : "password"} value={current} onChange={e => setCurrent(e.target.value)}/>
              <span className="tail" onClick={() => setShow(!show)}><Icon name={show ? "eyeOff" : "eye"} size={16}/></span>
            </div>
          </div>
          <div className="field">
            <label>New Password</label>
            <div className="input-with-icon">
              <Icon name="lock" size={16}/>
              <input className="input" type={show ? "text" : "password"} value={next} onChange={e => setNext(e.target.value)}/>
            </div>
            {next && (
              <div className="row" style={{gap: 6, marginTop: 4, alignItems: "center"}}>
                <div className="row" style={{gap: 3, flex: 1}}>
                  {[0,1,2,3].map(i => (
                    <span key={i} style={{flex: 1, height: 4, borderRadius: 999, background: i < strength.level ? strength.color : "var(--surface-2)"}}/>
                  ))}
                </div>
                <span style={{fontSize: 11, color: strength.color, fontWeight: 600, minWidth: 80, textAlign: "right"}}>{strength.label}</span>
              </div>
            )}
          </div>
          <div className="field">
            <label>Confirm New Password</label>
            <div className="input-with-icon">
              <Icon name="lock" size={16}/>
              <input className="input" type={show ? "text" : "password"} value={confirm} onChange={e => setConfirm(e.target.value)}/>
            </div>
            {confirm && next !== confirm && <span className="err"><Icon name="warning" size={11}/> Passwords do not match.</span>}
          </div>
          <div>
            <button className="btn primary" onClick={onSave}>Update Password</button>
          </div>
        </div>
      </div>

      <div className="divider"/>

      <div>
        <h4 style={{margin: "0 0 14px", fontSize: 12, fontWeight: 700, color: "var(--text-2)", textTransform: "uppercase", letterSpacing: "0.06em"}}>Active Sessions</h4>
        <div className="bb-card flush">
          <table className="bb-table">
            <thead>
              <tr><th>Device</th><th>Location</th><th>Last Active</th><th style={{textAlign:"right"}}>Action</th></tr>
            </thead>
            <tbody>
              {SESSIONS.map(s => (
                <tr key={s.id}>
                  <td><span style={{fontSize: 13, fontWeight: s.current ? 600 : 500}}>{s.device}</span></td>
                  <td className="muted">{s.location}</td>
                  <td className="muted">{s.lastActive}</td>
                  <td style={{textAlign: "right"}}>
                    {s.current ? (
                      <span className="badge active">This Device</span>
                    ) : (
                      <a className="link" style={{fontSize: 12, color: "var(--coral)", cursor: "pointer"}} onClick={() => onRevoke(s.device)}>Revoke</a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="btn ghost" style={{marginTop: 12}} onClick={() => onRevoke()}>Revoke All Other Sessions</button>
      </div>
    </div>
  );
}

function passwordStrength(pwd) {
  if (!pwd) return { level: 0, label: "", color: "var(--text-3)" };
  let s = 0;
  if (pwd.length >= 8) s++;
  if (pwd.length >= 12) s++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) s++;
  if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) s++;
  const map = [
    { level: 1, label: "Weak",       color: "var(--coral)" },
    { level: 2, label: "Fair",       color: "var(--gold)" },
    { level: 3, label: "Strong",     color: "var(--voxel)" },
    { level: 4, label: "Very Strong", color: "var(--voxel)" },
  ];
  return s > 0 ? map[s-1] : { level: 1, label: "Weak", color: "var(--coral)" };
}

window.SettingsScreen = SettingsScreen;
