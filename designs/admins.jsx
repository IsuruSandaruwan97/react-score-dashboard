// Screen 8 — Admin Management (Super Admin only)

function AdminsScreen({ onToast }) {
  const { ADMINS } = window.BBDATA;
  const [q, setQ] = React.useState("");
  const [showAdd, setShowAdd] = React.useState(false);
  const [editing, setEditing] = React.useState(null);
  const [confirmDisable, setConfirmDisable] = React.useState(null);

  const filtered = ADMINS.filter(a =>
    !q || a.name.toLowerCase().includes(q.toLowerCase()) || a.email.toLowerCase().includes(q.toLowerCase())
  );

  const active = ADMINS.filter(a => a.status === "active").length;
  const disabled = ADMINS.length - active;

  return (
    <div className="bb-grid-aside-r">
      <div className="col" style={{gap: 14}}>
        <div className="admins-controls">
          <div className="bb-search" style={{flex: 1, padding: "9px 16px"}}>
            <Icon name="search" size={16}/>
            <input placeholder="Search admins…" value={q} onChange={e => setQ(e.target.value)}/>
          </div>
          <button className="btn primary" onClick={() => setShowAdd(true)}><Icon name="plus" size={14}/> Add Admin</button>
          <style>{`
            .admins-controls { display: flex; gap: 10px; align-items: center; }
            @media (max-width: 720px) {
              .admins-controls { flex-wrap: wrap; }
              .admins-controls > .bb-search { flex: 1 1 100% !important; min-width: 0 !important; }
            }
          `}</style>
        </div>

        <div className="bb-card flush">
          <table className="bb-table">
            <thead>
              <tr>
                <th>Admin</th>
                <th className="hide-mobile">Email</th>
                <th>Status</th>
                <th className="hide-mobile">Last Active</th>
                <th className="hide-mobile">Created On</th>
                <th style={{width: 140, textAlign: "right"}}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(a => (
                <tr key={a.id}>
                  <td>
                    <div className="row" style={{gap: 12}}>
                      <div style={{position: "relative"}}>
                        <div className={"avatar " + a.color} style={{width: 36, height: 36, fontSize: 12}}>{a.avatar}</div>
                        {a.online && (
                          <span style={{position: "absolute", bottom: -1, right: -1, width: 10, height: 10, borderRadius: "50%", background: "var(--voxel)", border: "2px solid var(--surface)"}}/>
                        )}
                      </div>
                      <div>
                        <div style={{fontSize: 13.5, fontWeight: 600, lineHeight: 1.2}}>{a.name}</div>
                        {a.role === "super" && <div style={{fontSize: 9, fontWeight: 800, letterSpacing: "0.08em", color: "var(--voxel)", marginTop: 3}}>SUPER ADMIN</div>}
                      </div>
                    </div>
                  </td>
                  <td className="muted hide-mobile">{a.email}</td>
                  <td>
                    <span className={"badge " + (a.status === "active" ? "active" : "disabled")}>
                      {a.status === "active" ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td className="muted hide-mobile">{a.lastActive}</td>
                  <td className="muted hide-mobile">{a.createdOn}</td>
                  <td>
                    <div className="row" style={{gap: 8, justifyContent: "flex-end"}}>
                      <span className={"toggle " + (a.status === "active" ? "on" : "")} onClick={() => {
                        if (a.status === "active") setConfirmDisable(a);
                        else onToast(a.name + " enabled");
                      }}/>
                      <button className="btn ghost icon-only" style={{width: 30, height: 30}} onClick={() => setEditing(a)}><Icon name="edit" size={12}/></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span>Showing {filtered.length} of {ADMINS.length} admins</span>
          <div className="pages">
            <span className="page disabled"><Icon name="chevL" size={14}/></span>
            <span className="page active">1</span>
            <span className="page"><Icon name="chevR" size={14}/></span>
          </div>
        </div>
      </div>

      <div className="col" style={{gap: 14}}>
        <div className="bb-card">
          <div className="card-h"><h3>Admin Overview</h3></div>
          <div style={{display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10}}>
            <div style={{padding: 14, background: "rgba(107,206,77,0.12)", borderRadius: 12, textAlign: "center"}}>
              <div style={{fontSize: 24, fontWeight: 800, color: "var(--voxel)"}}>{active}</div>
              <div className="muted" style={{fontSize: 11}}>Active</div>
            </div>
            <div style={{padding: 14, background: "var(--surface-soft)", borderRadius: 12, textAlign: "center"}}>
              <div style={{fontSize: 24, fontWeight: 800, color: "var(--text-3)"}}>{disabled}</div>
              <div className="muted" style={{fontSize: 11}}>Disabled</div>
            </div>
          </div>
        </div>

        <div className="bb-card">
          <div className="card-h"><h3>Recently Active</h3></div>
          <div className="col" style={{gap: 12}}>
            {ADMINS.filter(a => a.online).slice(0, 4).map(a => (
              <div key={a.id} className="row" style={{gap: 10}}>
                <div className={"avatar " + a.color} style={{width: 32, height: 32}}>{a.avatar}</div>
                <div style={{flex: 1, minWidth: 0}}>
                  <div style={{fontSize: 13, fontWeight: 600}}>{a.name}</div>
                  <div className="muted" style={{fontSize: 11}}>{a.inEvent ? "Scoring " + window._bb_eventName(a.inEvent).slice(0,20) + "…" : "Browsing dashboard"}</div>
                </div>
                <span className="muted" style={{fontSize: 11}}>{a.lastActive}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showAdd && <AddAdminModal onClose={() => setShowAdd(false)} onSave={() => {setShowAdd(false); onToast("Admin created successfully");}}/>}
      {editing && <EditAdminModal admin={editing} onClose={() => setEditing(null)} onSave={() => {setEditing(null); onToast("Admin updated");}}/>}
      {confirmDisable && (
        <div className="modal-overlay" onClick={() => setConfirmDisable(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{width: 440}}>
            <div className="modal-h"><h3>Disable admin?</h3></div>
            <p className="muted" style={{fontSize: 13.5, lineHeight: 1.55}}>Are you sure you want to disable <b style={{color: "var(--text)"}}>{confirmDisable.name}</b>? They will not be able to log in.</p>
            <div className="modal-footer">
              <button className="btn ghost" onClick={() => setConfirmDisable(null)}>Cancel</button>
              <button className="btn primary" style={{background: "var(--coral)"}} onClick={() => {setConfirmDisable(null); onToast(confirmDisable.name + " disabled", "error");}}>Disable Admin</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AddAdminModal({ onClose, onSave }) {
  const [form, setForm] = React.useState({name: "", email: "", password: "", confirm: ""});
  const [show1, setShow1] = React.useState(false);
  const [show2, setShow2] = React.useState(false);
  const [errs, setErrs] = React.useState({});

  const submit = () => {
    const e = {};
    if (!form.name) e.name = "This field is required.";
    if (!form.email) e.email = "This field is required.";
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Please enter a valid email address.";
    if (!form.password) e.password = "This field is required.";
    else if (form.password.length < 8) e.password = "Password must be at least 8 characters.";
    if (form.password !== form.confirm) e.confirm = "Passwords do not match.";
    setErrs(e);
    if (Object.keys(e).length === 0) onSave();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-h">
          <h3>Add New Admin</h3>
          <span className="x" onClick={onClose}><Icon name="x"/></span>
        </div>
        <div className="col" style={{gap: 14}}>
          <div className="field">
            <label>Full Name <span className="req">*</span></label>
            <input className={"input " + (errs.name ? "invalid" : "")} value={form.name} onChange={e => setForm({...form, name: e.target.value})}/>
            {errs.name && <span className="err"><Icon name="warning" size={11}/> {errs.name}</span>}
          </div>
          <div className="field">
            <label>Email Address <span className="req">*</span></label>
            <input className={"input " + (errs.email ? "invalid" : "")} value={form.email} onChange={e => setForm({...form, email: e.target.value})}/>
            {errs.email && <span className="err"><Icon name="warning" size={11}/> {errs.email}</span>}
          </div>
          <div className="field">
            <label>Password <span className="req">*</span></label>
            <div className="input-with-icon">
              <Icon name="lock" size={16}/>
              <input className={"input " + (errs.password ? "invalid" : "")} type={show1 ? "text" : "password"} value={form.password} onChange={e => setForm({...form, password: e.target.value})}/>
              <span className="tail" onClick={() => setShow1(!show1)}><Icon name={show1 ? "eyeOff" : "eye"} size={16}/></span>
            </div>
            <span className="helper">The admin will be able to change this after logging in. Minimum 8 characters.</span>
            {errs.password && <span className="err"><Icon name="warning" size={11}/> {errs.password}</span>}
          </div>
          <div className="field">
            <label>Confirm Password <span className="req">*</span></label>
            <div className="input-with-icon">
              <Icon name="lock" size={16}/>
              <input className={"input " + (errs.confirm ? "invalid" : "")} type={show2 ? "text" : "password"} value={form.confirm} onChange={e => setForm({...form, confirm: e.target.value})}/>
              <span className="tail" onClick={() => setShow2(!show2)}><Icon name={show2 ? "eyeOff" : "eye"} size={16}/></span>
            </div>
            {errs.confirm && <span className="err"><Icon name="warning" size={11}/> {errs.confirm}</span>}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={submit}><Icon name="plus" size={14}/> Create Admin</button>
        </div>
      </div>
    </div>
  );
}

function EditAdminModal({ admin, onClose, onSave }) {
  const [name, setName] = React.useState(admin.name);
  const [reset, setReset] = React.useState(false);
  const [pwd, setPwd] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-h">
          <h3>Edit Admin — {admin.name}</h3>
          <span className="x" onClick={onClose}><Icon name="x"/></span>
        </div>
        <div className="col" style={{gap: 14}}>
          <div className="field">
            <label>Full Name</label>
            <input className="input" value={name} onChange={e => setName(e.target.value)}/>
          </div>
          <div className="field">
            <label>Email <span className="muted" style={{fontWeight: 400}}>(read-only)</span></label>
            <input className="input" value={admin.email} readOnly style={{opacity: 0.6}}/>
          </div>
          <div className="row" style={{gap: 10, padding: 12, background: "var(--surface-soft)", borderRadius: 10}}>
            <span className={"toggle " + (reset ? "on" : "")} onClick={() => setReset(!reset)}/>
            <span style={{fontSize: 13}}>Reset Password</span>
          </div>
          {reset && (
            <>
              <div className="field">
                <label>New Password <span className="req">*</span></label>
                <input className="input" type="password" value={pwd} onChange={e => setPwd(e.target.value)}/>
              </div>
              <div className="field">
                <label>Confirm New Password <span className="req">*</span></label>
                <input className="input" type="password" value={confirm} onChange={e => setConfirm(e.target.value)}/>
              </div>
            </>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={onSave}>Save Changes</button>
        </div>
      </div>
    </div>
  );
}

window.AdminsScreen = AdminsScreen;
