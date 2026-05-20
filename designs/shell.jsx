// Shell: left nav rail, right user rail, topbar — shared across all authenticated screens

const NAV_ITEMS = [
  { id: "home",     label: "Dashboard",   icon: "home" },
  { id: "events",   label: "Events",      icon: "events" },
  { id: "players",  label: "Players",     icon: "players" },
  { id: "scores",   label: "Scores",      icon: "scores" },
  { id: "admins",   label: "Admins",      icon: "admins", super: true },
  { id: "audit",    label: "Audit Log",   icon: "audit" },
  { id: "settings", label: "Settings",    icon: "settings" },
];

function LeftNav({ active, onNav, role, onLogout, onProfile }) {
  return (
    <nav className="bb-nav">
      <button className="bb-logo" title="BLOCKBOARD" onClick={() => onNav("home")}>B</button>
      {NAV_ITEMS.filter(i => !i.super || role === "super").map(item => (
        <button
          key={item.id}
          className={"bb-nav-btn" + (active === item.id ? " active" : "")}
          onClick={() => onNav(item.id)}
        >
          <Icon name={item.icon} size={19}/>
          <span className="tip">{item.label}</span>
        </button>
      ))}
      <div className="bb-nav-spacer" />
      <button className="bb-nav-btn" onClick={onLogout} title="Sign out">
        <Icon name="logout" size={19}/>
        <span className="tip">Sign out</span>
      </button>
      <button className="bb-nav-avatar" onClick={onProfile}>NF</button>
    </nav>
  );
}

function TopBar({ title, user, role, query, onQuery }) {
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return (
    <header className="bb-topbar">
      <div className="bb-greet">
        <span className="crumb">{title}</span>
        <h1>
          {greet}, <b>{user}</b>
          <span className={"bb-role-badge " + (role === "super" ? "" : "admin")}>
            {role === "super" ? "SUPER ADMIN" : "ADMIN"}
          </span>
        </h1>
      </div>
      <div className="bb-search">
        <Icon name="search" size={16}/>
        <input
          placeholder="Search events, players, admins…"
          value={query}
          onChange={e => onQuery(e.target.value)}
        />
      </div>
      <div className="bb-top-actions">
        <button className="bb-icon-btn"><Icon name="cart" size={18}/></button>
        <button className="bb-icon-btn">
          <Icon name="bell" size={18}/>
          <span className="dot" />
        </button>
      </div>
    </header>
  );
}

function RightRail({ admins, onAdminClick }) {
  const online = admins.filter(a => a.online);
  const offline = admins.filter(a => !a.online);
  return (
    <aside className="bb-rail">
      <div className="bb-rail-me" title="You">NF</div>

      <div className="bb-rail-section" style={{position:"relative"}}>
        <Icon name="players" size={20}/>
        <span className="count">{online.length}</span>
      </div>

      {online.map(a => (
        <div className="bb-rail-user" key={a.id} title={a.name} onClick={() => onAdminClick && onAdminClick(a)}>
          <div className={"bb-rail-avatar avatar " + (a.color || "")}>{a.avatar}</div>
          <div className={"bb-rail-status " + (a.inEvent ? "scoring" : "online")} />
          {a.inEvent && <span className="bb-rail-tag">SCORING</span>}
        </div>
      ))}

      <div className="bb-rail-section" style={{position:"relative", marginTop: 18}}>
        <Icon name="chat" size={20}/>
      </div>

      {offline.slice(0, 4).map(a => (
        <div className="bb-rail-user" key={a.id} title={a.name + " — offline"}>
          <div className={"bb-rail-avatar avatar " + (a.color || "")} style={{opacity: 0.55}}>{a.avatar}</div>
          <div className="bb-rail-status offline" />
        </div>
      ))}
    </aside>
  );
}

window.LeftNav = LeftNav;
window.TopBar = TopBar;
window.RightRail = RightRail;
window.NAV_ITEMS = NAV_ITEMS;
