// Screen 9 — Audit Log

function AuditScreen({ role, onToast }) {
  const { AUDIT_LOG } = window.BBDATA;
  const [q, setQ] = React.useState("");
  const [actionFilter, setActionFilter] = React.useState("all");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [start, setStart] = React.useState("");
  const [end, setEnd] = React.useState("");
  const [expanded, setExpanded] = React.useState(null);

  const filtered = AUDIT_LOG.filter((l) => {
    if (actionFilter !== "all" && l.action !== actionFilter) return false;
    if (roleFilter !== "all" && l.role !== roleFilter) return false;
    if (
      q &&
      !l.user.toLowerCase().includes(q.toLowerCase()) &&
      !l.detail.toLowerCase().includes(q.toLowerCase())
    )
      return false;
    return true;
  });

  const activeFilters =
    actionFilter !== "all" || roleFilter !== "all" || start || end || q;

  const ACTION_TYPES = [
    "LOGIN",
    "LOGOUT",
    "CREATE",
    "UPDATE",
    "DELETE",
    "ENABLE",
    "DISABLE",
    "UPLOAD",
    "EXPORT",
  ];
  const actionCounts = ACTION_TYPES.map((a) => ({
    action: a,
    count: AUDIT_LOG.filter((l) => l.action === a).length,
  }));

  return (
    <div className="bb-grid-aside-r">
      <div className="col" style={{ gap: 14 }}>
        {/* Filter bar */}
        <div className="bb-card tight" style={{ padding: 14 }}>
          <div className="col" style={{ gap: 10 }}>
            <div className="bb-search" style={{ padding: "8px 14px" }}>
              <Icon name="search" size={16} />
              <input
                placeholder="Search user or action…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
              <BBSelect
                width={160}
                value={actionFilter}
                onChange={setActionFilter}
                options={[
                  { value: "all", label: "All Actions" },
                  ...ACTION_TYPES.map((a) => ({ value: a, label: a })),
                ]}
              />
              <BBSelect
                width={150}
                value={roleFilter}
                onChange={setRoleFilter}
                options={[
                  { value: "all", label: "All Roles" },
                  { value: "super", label: "Super Admin" },
                  { value: "admin", label: "Admin" },
                ]}
              />
              <input
                className="input"
                type="text"
                placeholder="Start date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                style={{ width: 130 }}
                onFocus={(e) => (e.target.type = "date")}
                onBlur={(e) => !e.target.value && (e.target.type = "text")}
              />
              <input
                className="input"
                type="text"
                placeholder="End date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                style={{ width: 130 }}
                onFocus={(e) => (e.target.type = "date")}
                onBlur={(e) => !e.target.value && (e.target.type = "text")}
              />
              <div className="spacer" />
              {activeFilters && (
                <button
                  className="btn ghost sm"
                  onClick={() => {
                    setActionFilter("all");
                    setRoleFilter("all");
                    setStart("");
                    setEnd("");
                    setQ("");
                  }}
                >
                  <Icon name="x" size={12} /> Clear
                </button>
              )}
              {role === "super" && (
                <button
                  className="btn ghost sm"
                  onClick={() => onToast("Exporting audit log…")}
                >
                  <Icon name="download" size={12} /> Export
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="bb-card flush">
          <table className="bb-table">
            <thead>
              <tr>
                <th style={{ width: 160 }} className="hide-mobile">
                  Timestamp
                </th>
                <th>User</th>
                <th style={{ width: 110 }}>Action</th>
                <th>Details</th>
                <th style={{ width: 130 }} className="hide-mobile">
                  IP Address
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => (
                <React.Fragment key={l.id}>
                  <tr
                    onClick={() => setExpanded(expanded === l.id ? null : l.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <td
                      className="mono muted hide-mobile"
                      style={{ fontSize: 11.5 }}
                    >
                      {l.ts}
                    </td>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        <div
                          className={"avatar " + window._bb_adminColor(l.user)}
                          style={{ width: 28, height: 28, fontSize: 10 }}
                        >
                          {window._bb_initials(l.user)}
                        </div>
                        <div>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 600,
                              lineHeight: 1.2,
                            }}
                          >
                            {l.user}
                          </div>
                          <div
                            style={{
                              fontSize: 10,
                              color:
                                l.role === "super"
                                  ? "var(--voxel)"
                                  : "var(--sky)",
                              fontWeight: 700,
                              letterSpacing: "0.06em",
                              marginTop: 2,
                            }}
                          >
                            {l.role === "super" ? "SUPER" : "ADMIN"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={"action-tag " + l.action}>
                        {l.action}
                      </span>
                    </td>
                    <td style={{ fontSize: 12.5 }}>{l.detail}</td>
                    <td
                      className="mono muted hide-mobile"
                      style={{ fontSize: 11.5 }}
                    >
                      {l.ip}
                    </td>
                  </tr>
                  {expanded === l.id && (
                    <tr>
                      <td
                        colSpan={5}
                        style={{
                          background: "var(--surface-soft)",
                          padding: 18,
                        }}
                      >
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(4, 1fr)",
                            gap: 16,
                          }}
                        >
                          <DetailKV k="Full Timestamp" v={l.ts + " UTC"} />
                          <DetailKV
                            k="Session ID"
                            v={"sess_" + (l.id * 4242).toString(36)}
                          />
                          <DetailKV k="User Agent" v="Chrome/124.0 macOS" />
                          <DetailKV k="Relative" v={l.relative} />
                        </div>
                        <div
                          style={{
                            marginTop: 12,
                            paddingTop: 12,
                            borderTop: "1px solid var(--border)",
                          }}
                        >
                          <div
                            className="muted"
                            style={{ fontSize: 11, marginBottom: 4 }}
                          >
                            Full action details
                          </div>
                          <div style={{ fontSize: 13 }}>{l.detail}</div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="muted"
                    style={{ textAlign: "center", padding: 40 }}
                  >
                    No log entries match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span>
            Showing {filtered.length} of {AUDIT_LOG.length} entries · 50 per
            page
          </span>
          <div className="pages">
            <span className="page disabled">
              <Icon name="chevL" size={14} />
            </span>
            <span className="page active">1</span>
            <span className="page">2</span>
            <span className="page">3</span>
            <span className="page muted">…</span>
            <span className="page">12</span>
            <span className="page">
              <Icon name="chevR" size={14} />
            </span>
          </div>
        </div>
      </div>

      <div className="col" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h">
            <h3>Activity Summary</h3>
          </div>
          <div className="col" style={{ gap: 14 }}>
            <div
              className="row"
              style={{
                justifyContent: "space-between",
                padding: 14,
                background: "rgba(236,87,81,0.12)",
                borderRadius: 12,
              }}
            >
              <div>
                <div className="muted" style={{ fontSize: 11 }}>
                  Today
                </div>
                <div
                  style={{
                    fontSize: 24,
                    fontWeight: 800,
                    color: "var(--coral)",
                  }}
                >
                  {
                    AUDIT_LOG.filter((l) => l.ts.startsWith("2026-05-19"))
                      .length
                  }
                </div>
              </div>
              <Icon
                name="bolt"
                size={32}
                style={{ color: "var(--coral)", opacity: 0.5 }}
              />
            </div>
            <div
              className="row"
              style={{
                justifyContent: "space-between",
                padding: 14,
                background: "var(--surface-soft)",
                borderRadius: 12,
              }}
            >
              <div>
                <div className="muted" style={{ fontSize: 11 }}>
                  This Week
                </div>
                <div style={{ fontSize: 24, fontWeight: 800 }}>
                  {AUDIT_LOG.length}
                </div>
              </div>
              <Icon
                name="calendar"
                size={32}
                style={{ color: "var(--text-3)" }}
              />
            </div>
          </div>
        </div>

        <div className="bb-card">
          <div className="card-h">
            <h3>By Action Type</h3>
          </div>
          <div className="col" style={{ gap: 8 }}>
            {actionCounts
              .filter((a) => a.count > 0)
              .map((a) => (
                <div
                  key={a.action}
                  className="row"
                  style={{ justifyContent: "space-between" }}
                >
                  <span className={"action-tag " + a.action}>{a.action}</span>
                  <b style={{ fontSize: 13 }}>{a.count}</b>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailKV({ k, v }) {
  return (
    <div>
      <div className="muted" style={{ fontSize: 11, marginBottom: 2 }}>
        {k}
      </div>
      <div style={{ fontSize: 13 }} className="mono">
        {v}
      </div>
    </div>
  );
}

window.AuditScreen = AuditScreen;
