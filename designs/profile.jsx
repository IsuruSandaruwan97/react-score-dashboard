// Screen 11 — Profile

function ProfileScreen({ role, onToast }) {
  const { LOGIN_HISTORY } = window.BBDATA;
  const [editing, setEditing] = React.useState(false);
  const [name, setName] = React.useState("Nimesh Fernando");
  const [email, setEmail] = React.useState("nimesh.f@blockboard.lk");
  const [origName] = React.useState(name);
  const [origEmail] = React.useState(email);

  return (
    <div className="bb-grid-aside-l wide-aside">
      {/* Left profile card */}
      <div className="bb-card flush" style={{overflow: "hidden"}}>
        <div style={{height: 100, background: "linear-gradient(135deg, #d44640, #ec5751)", position: "relative"}}>
          <div style={{position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)", backgroundSize: "20px 20px"}}/>
          <div style={{position: "absolute", top: 18, right: 24, width: 38, height: 38, borderRadius: 9, background: "linear-gradient(135deg, #6bce4d, #3f9c2c)", transform: "rotate(-12deg)", boxShadow: "inset 0 -5px 0 rgba(0,0,0,0.15)"}}/>
          <div style={{position: "absolute", top: 48, right: 64, width: 26, height: 26, borderRadius: 6, background: "linear-gradient(135deg, #f5b945, #c98a1c)", transform: "rotate(20deg)"}}/>
        </div>
        <div style={{padding: "0 24px 24px", textAlign: "center", marginTop: -48}}>
          <div style={{position: "relative", display: "inline-block"}}>
            <div className="avatar coral xl" style={{width: 96, height: 96, fontSize: 32, border: "4px solid var(--surface)", boxShadow: "0 10px 24px -8px rgba(0,0,0,0.4)"}}>NF</div>
            <button className="btn icon-only" style={{position: "absolute", bottom: 0, right: 0, width: 30, height: 30, background: "var(--coral)", color: "white", border: "3px solid var(--surface)"}}><Icon name="camera" size={12}/></button>
          </div>
          <h2 style={{margin: "12px 0 4px", fontSize: 20, fontWeight: 800}}>{name}</h2>
          <div className="muted" style={{fontSize: 13, marginBottom: 8}}>{email}</div>
          <span className="bb-role-badge" style={{marginLeft: 0}}>SUPER ADMIN</span>

          <div className="divider" style={{margin: "20px 0"}}/>

          <div className="col" style={{gap: 10}}>
            <ProfileRow icon="calendar" label="Member since" value="Jan 12, 2024"/>
            <ProfileRow icon="events" label="Events created" value="8"/>
            <ProfileRow icon="players" label="Players managed" value="254"/>
            <ProfileRow icon="bolt" label="Actions logged" value="1,247"/>
          </div>
        </div>
      </div>

      {/* Right content */}
      <div className="col" style={{gap: 18}}>
        <div className="bb-card">
          <div className="card-h">
            <h3>Personal Information</h3>
            {!editing ? (
              <button className="btn ghost sm" onClick={() => setEditing(true)}><Icon name="edit" size={12}/> Edit Information</button>
            ) : (
              <div className="row" style={{gap: 8}}>
                <button className="btn ghost sm" onClick={() => {setName(origName); setEmail(origEmail); setEditing(false);}}>Cancel</button>
                <button className="btn primary sm" onClick={() => {setEditing(false); onToast("Profile updated");}}>Save Changes</button>
              </div>
            )}
          </div>

          <div style={{display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16}}>
            <ProfileField label="Full Name" value={name} editing={editing} onChange={setName}/>
            <ProfileField label="Email" value={email} editing={editing} onChange={setEmail}/>
            <ProfileField label="Role" value="Super Admin" editing={false} readOnly/>
            <ProfileField label="Joined" value="January 12, 2024" editing={false} readOnly/>
          </div>
        </div>

        <div className="bb-card">
          <div className="card-h">
            <h3>Recent Login History</h3>
            <span className="muted" style={{fontSize: 12}}>Last {LOGIN_HISTORY.length} attempts</span>
          </div>
          <div className="bb-card flush" style={{padding: 0}}>
            <table className="bb-table" style={{background: "transparent"}}>
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Device</th>
                  <th>IP Address</th>
                  <th style={{width: 100}}>Status</th>
                </tr>
              </thead>
              <tbody>
                {LOGIN_HISTORY.map((l,i) => (
                  <tr key={i}>
                    <td style={{fontSize: 13}}>{l.ts}</td>
                    <td className="muted">{l.device}</td>
                    <td className="mono muted" style={{fontSize: 11.5}}>{l.ip}</td>
                    <td>
                      {l.status === "success" ? (
                        <span className="badge active"><Icon name="check" size={11}/> Success</span>
                      ) : (
                        <span className="badge live"><Icon name="x" size={11}/> Failed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="muted" style={{fontSize: 12, textAlign: "center", padding: 8}}>
          Having issues? <a style={{color: "var(--coral)", cursor: "pointer"}}>Contact your Super Admin</a>.
        </div>
      </div>
    </div>
  );
}

function ProfileRow({ icon, label, value }) {
  return (
    <div className="row" style={{justifyContent: "space-between"}}>
      <span className="row" style={{gap: 8, fontSize: 12, color: "var(--text-2)"}}>
        <Icon name={icon} size={14}/> {label}
      </span>
      <b style={{fontSize: 13}}>{value}</b>
    </div>
  );
}

function ProfileField({ label, value, editing, onChange, readOnly }) {
  return (
    <div className="field">
      <label>{label}</label>
      {editing && !readOnly ? (
        <input className="input" value={value} onChange={e => onChange(e.target.value)}/>
      ) : (
        <div style={{padding: "11px 14px", background: "var(--surface-soft)", borderRadius: 11, fontSize: 14, color: readOnly ? "var(--text-3)" : "var(--text)"}}>
          {value}
        </div>
      )}
    </div>
  );
}

window.ProfileScreen = ProfileScreen;
