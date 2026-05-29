// Screen 4 — Create / Edit Event (4-step wizard, Super Admin only)

function EventCreateScreen({ onCancel, onComplete }) {
  const [step, setStep] = React.useState(1);
  const [details, setDetails] = React.useState({
    name: "Maha Sivarathri Build Fest",
    description:
      "Themed night-build challenge for the Maha Sivarathri community celebration.",
    color: "#b56bd4",
    rounds: 3,
  });
  const [errs, setErrs] = React.useState({});

  const [roundConfig, setRoundConfig] = React.useState([
    {
      name: "Round 1 — Night Temple",
      criteria: [
        { name: "Creativity", max: 100 },
        { name: "Detail", max: 80 },
        { name: "Theme", max: 60 },
      ],
    },
    {
      name: "Round 2 — Star Lantern",
      criteria: [
        { name: "Innovation", max: 100 },
        { name: "Lighting", max: 80 },
      ],
    },
    {
      name: "Round 3 — Finale Diorama",
      criteria: [
        { name: "Overall Vision", max: 100 },
        { name: "Polish", max: 80 },
        { name: "Crowd Vote", max: 60 },
      ],
    },
  ]);

  const [fields, setFields] = React.useState([
    { name: "Full Name", type: "Text", required: true, default: true },
    { name: "Email", type: "Email", required: true, default: true },
    { name: "IGN", type: "Text", required: true, default: true },
    { name: "Discord Tag", type: "Text", required: false, default: false },
  ]);

  const validateStep1 = () => {
    const e = {};
    if (!details.name) e.name = "This field is required.";
    if (!details.rounds || details.rounds < 1)
      e.rounds = "Value must be between 1 and 20.";
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (step === 1 && !validateStep1()) return;
    setStep((s) => Math.min(4, s + 1));
  };
  const back = () => setStep((s) => Math.max(1, s - 1));

  const STEPS = [
    "Event Details",
    "Round Configuration",
    "Player Fields",
    "Review & Create",
  ];

  return (
    <div className="bb-card">
      <div className="row" style={{ marginBottom: 22 }}>
        <button className="btn ghost sm" onClick={onCancel}>
          <Icon name="chevL" size={14} /> Back to Events
        </button>
        <div className="spacer" />
        <div className="muted" style={{ fontSize: 12 }}>
          Step {step} of 4
        </div>
      </div>

      {/* Step progress */}
      <div className="steps">
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div
              className={
                "step " +
                (step === i + 1 ? "active" : step > i + 1 ? "done" : "")
              }
            >
              <span className="num">
                {step > i + 1 ? <Icon name="check" size={14} /> : i + 1}
              </span>
              <span className="lbl">{s}</span>
            </div>
            {i < STEPS.length - 1 && (
              <span className={"bar " + (step > i + 1 ? "done" : "")} />
            )}
          </React.Fragment>
        ))}
      </div>

      <div style={{ minHeight: 380 }}>
        {step === 1 && (
          <Step1Details details={details} setDetails={setDetails} errs={errs} />
        )}
        {step === 2 && (
          <Step2Rounds
            details={details}
            roundConfig={roundConfig}
            setRoundConfig={setRoundConfig}
          />
        )}
        {step === 3 && <Step3Fields fields={fields} setFields={setFields} />}
        {step === 4 && (
          <Step4Review
            details={details}
            roundConfig={roundConfig}
            fields={fields}
            setStep={setStep}
          />
        )}
      </div>

      <div
        className="row"
        style={{
          marginTop: 22,
          paddingTop: 18,
          borderTop: "1px solid var(--border)",
        }}
      >
        {step > 1 ? (
          <button className="btn ghost" onClick={back}>
            <Icon name="chevL" size={14} /> Back
          </button>
        ) : (
          <button className="btn ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <div className="spacer" />
        {step < 4 ? (
          <button className="btn primary" onClick={next}>
            Next <Icon name="chevR" size={14} />
          </button>
        ) : (
          <button className="btn primary" onClick={() => onComplete(details)}>
            <Icon name="check" size={14} /> Create Event
          </button>
        )}
      </div>
    </div>
  );
}

function Step1Details({ details, setDetails, errs }) {
  const BANNER_COLORS = [
    "#ec5751",
    "#f5b945",
    "#6bce4d",
    "#7ab8e6",
    "#b56bd4",
    "#e07a3a",
    "#3eb8a8",
    "#d44a8e",
  ];
  return (
    <div className="col" style={{ gap: 18, maxWidth: 600 }}>
      <h3 style={{ margin: 0, fontSize: 20 }}>Event Details</h3>
      <p className="muted" style={{ margin: "-10px 0 0", fontSize: 13 }}>
        Tell us the basics of your event. You'll configure rounds and player
        fields next.
      </p>

      <div className="field">
        <label>
          Event Name <span className="req">*</span>
        </label>
        <input
          className={"input " + (errs.name ? "invalid" : "")}
          value={details.name}
          onChange={(e) => setDetails({ ...details, name: e.target.value })}
          placeholder="e.g. Vesak Minecraft Event 2025"
        />
        {errs.name && (
          <span className="err">
            <Icon name="warning" size={11} /> {errs.name}
          </span>
        )}
      </div>

      <div className="field">
        <label>
          Description{" "}
          <span className="muted" style={{ fontWeight: 400 }}>
            (optional)
          </span>
        </label>
        <textarea
          className="input"
          rows={3}
          value={details.description}
          onChange={(e) =>
            setDetails({ ...details, description: e.target.value })
          }
          placeholder="A short note for admins about this event."
        />
      </div>

      <div className="row" style={{ gap: 18, alignItems: "flex-start" }}>
        <div className="field" style={{ flex: 1 }}>
          <label>Banner Color</label>
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            {BANNER_COLORS.map((c) => (
              <span
                key={c}
                className={"swatch " + (details.color === c ? "active" : "")}
                style={{ background: c, width: 36, height: 36 }}
                onClick={() => setDetails({ ...details, color: c })}
              />
            ))}
          </div>
        </div>
        <div className="field" style={{ width: 200 }}>
          <label>
            Number of Rounds <span className="req">*</span>
          </label>
          <BBNumber
            value={details.rounds}
            onChange={(v) => setDetails({ ...details, rounds: v })}
            min={1}
            max={20}
            invalid={!!errs.rounds}
          />
          {errs.rounds && (
            <span className="err">
              <Icon name="warning" size={11} /> {errs.rounds}
            </span>
          )}
          <span className="helper">Between 1 and 20 rounds.</span>
        </div>
      </div>

      {/* Live preview */}
      <div className="field">
        <label>Preview</label>
        <div
          style={{
            borderRadius: 14,
            overflow: "hidden",
            border: "1px solid var(--border)",
          }}
        >
          <div
            style={{
              height: 70,
              background: details.color,
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            />
          </div>
          <div style={{ padding: 14, background: "var(--surface)" }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>
              {details.name || "Event Name"}
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
              {details.rounds} rounds · 0 players · Disabled
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Step2Rounds({ details, roundConfig, setRoundConfig }) {
  // Make sure roundConfig matches the count
  React.useEffect(() => {
    if (roundConfig.length < details.rounds) {
      setRoundConfig([
        ...roundConfig,
        ...Array(details.rounds - roundConfig.length)
          .fill(0)
          .map((_, i) => ({
            name: `Round ${roundConfig.length + i + 1}`,
            criteria: [{ name: "Creativity", max: 100 }],
          })),
      ]);
    } else if (roundConfig.length > details.rounds) {
      setRoundConfig(roundConfig.slice(0, details.rounds));
    }
  }, [details.rounds]);

  const updateRound = (i, patch) =>
    setRoundConfig(
      roundConfig.map((r, j) => (j === i ? { ...r, ...patch } : r)),
    );
  const addCriterion = (i) =>
    updateRound(i, {
      criteria: [...roundConfig[i].criteria, { name: "", max: 100 }],
    });
  const removeCriterion = (i, j) =>
    updateRound(i, {
      criteria: roundConfig[i].criteria.filter((_, k) => k !== j),
    });
  const updateCriterion = (i, j, patch) =>
    updateRound(i, {
      criteria: roundConfig[i].criteria.map((c, k) =>
        k === j ? { ...c, ...patch } : c,
      ),
    });

  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="row">
        <div>
          <h3 style={{ margin: 0, fontSize: 20 }}>Round Configuration</h3>
          <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
            Define the scoring criteria for each round. Players will be scored
            against these.
          </p>
        </div>
        <div className="spacer" />
        <span className="badge">{details.rounds} rounds total</span>
      </div>

      <div className="col" style={{ gap: 12 }}>
        {roundConfig.map((r, i) => (
          <div
            key={i}
            className="bb-card tight"
            style={{ background: "var(--surface-soft)" }}
          >
            <div className="row" style={{ gap: 12, marginBottom: 12 }}>
              <span className="rank-pill" style={{ background: details.color }}>
                {i + 1}
              </span>
              <input
                className="input"
                style={{ flex: 1 }}
                value={r.name}
                onChange={(e) => updateRound(i, { name: e.target.value })}
                placeholder={`Round ${i + 1} Name`}
              />
              <span className="muted" style={{ fontSize: 12 }}>
                Max total:{" "}
                <b style={{ color: "var(--text)" }}>
                  {r.criteria.reduce((s, c) => s + (Number(c.max) || 0), 0)}
                </b>
              </span>
            </div>
            <div className="col" style={{ gap: 6 }}>
              {r.criteria.map((c, j) => (
                <div className="row" key={j} style={{ gap: 8 }}>
                  <input
                    className="input"
                    style={{ flex: 1 }}
                    value={c.name}
                    onChange={(e) =>
                      updateCriterion(i, j, { name: e.target.value })
                    }
                    placeholder="Criterion (e.g. Creativity)"
                  />
                  <BBNumber
                    width={140}
                    value={c.max}
                    onChange={(v) => updateCriterion(i, j, { max: v })}
                    min={0}
                    max={500}
                    step={5}
                  />
                  <button
                    className="btn ghost icon-only"
                    style={{ width: 38, height: 38 }}
                    onClick={() => removeCriterion(i, j)}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </div>
              ))}
              <button
                className="btn ghost sm"
                style={{ alignSelf: "flex-start", marginTop: 6 }}
                onClick={() => addCriterion(i)}
              >
                <Icon name="plus" size={12} /> Add Criterion
              </button>
            </div>
          </div>
        ))}
      </div>

      <style>{`
        .rank-pill {
          width: 32px; height: 32px; border-radius: 8px;
          display: grid; place-items: center;
          color: white; font-weight: 800;
          box-shadow: inset 0 -4px 0 rgba(0,0,0,0.18);
        }
      `}</style>
    </div>
  );
}

function Step3Fields({ fields, setFields }) {
  const update = (i, patch) =>
    setFields(fields.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const remove = (i) => setFields(fields.filter((_, j) => j !== i));
  const add = () =>
    setFields([
      ...fields,
      { name: "", type: "Text", required: false, default: false },
    ]);

  return (
    <div className="col" style={{ gap: 16 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 20 }}>Player Fields</h3>
        <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
          Configure what data you'll collect for each player in this event.
        </p>
      </div>

      <div
        className="bb-card tight"
        style={{
          background: "rgba(122,184,230,0.08)",
          borderColor: "rgba(122,184,230,0.2)",
        }}
      >
        <div
          className="row"
          style={{ gap: 10, fontSize: 12, color: "var(--text-2)" }}
        >
          <Icon name="info" size={14} />{" "}
          <span>
            <b>Player ID</b> and <b>Created At</b> are always included
            automatically.
          </span>
        </div>
      </div>

      <div className="col" style={{ gap: 8 }}>
        <div
          className="row"
          style={{
            padding: "0 4px 6px",
            color: "var(--text-3)",
            fontSize: 11,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            fontWeight: 600,
          }}
        >
          <span style={{ flex: 1 }}>Field Name</span>
          <span style={{ width: 140 }}>Type</span>
          <span style={{ width: 100, textAlign: "center" }}>Required</span>
          <span style={{ width: 40 }}></span>
        </div>
        {fields.map((f, i) => (
          <div className="row" key={i} style={{ gap: 8 }}>
            <input
              className="input"
              style={{ flex: 1 }}
              value={f.name}
              onChange={(e) => update(i, { name: e.target.value })}
              placeholder="e.g. Discord Tag"
              disabled={f.default}
            />
            <BBSelect
              width={140}
              value={f.type}
              onChange={(v) => update(i, { type: v })}
              disabled={f.default}
              options={["Text", "Email", "Number", "URL"]}
            />
            <div style={{ width: 100, display: "grid", placeItems: "center" }}>
              <span
                className={"toggle " + (f.required ? "on" : "")}
                onClick={() => update(i, { required: !f.required })}
              />
            </div>
            <button
              className="btn ghost icon-only"
              style={{ width: 38, height: 38 }}
              onClick={() => remove(i)}
              disabled={f.default}
            >
              <Icon name="trash" size={14} />
            </button>
          </div>
        ))}
        <button
          className="btn ghost sm"
          style={{ alignSelf: "flex-start", marginTop: 6 }}
          onClick={add}
        >
          <Icon name="plus" size={12} /> Add Field
        </button>
      </div>

      {/* Sample preview */}
      <div className="col" style={{ gap: 8, marginTop: 8 }}>
        <label
          style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)" }}
        >
          Sample Excel preview
        </label>
        <div className="bb-card flush" style={{ overflow: "auto" }}>
          <table className="bb-table">
            <thead>
              <tr>
                <th>player_id</th>
                {fields.map((f, i) => (
                  <th key={i}>
                    {f.name.toLowerCase().replace(/\s+/g, "_") || "—"}
                  </th>
                ))}
                <th>created_at</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3].map((n) => (
                <tr key={n}>
                  <td className="mono muted">{`p_${1000 + n}`}</td>
                  {fields.map((f, i) => (
                    <td key={i} className="muted mono">
                      sample_{i}_{n}
                    </td>
                  ))}
                  <td className="mono muted">2026-05-19</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Step4Review({ details, roundConfig, fields, setStep }) {
  return (
    <div className="col" style={{ gap: 18 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 20 }}>Review & Create</h3>
        <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
          One last look before you commit. Edit any section by clicking its
          link.
        </p>
      </div>

      <div
        className="bb-card tight"
        style={{
          background: "rgba(245,185,69,0.08)",
          borderColor: "rgba(245,185,69,0.22)",
        }}
      >
        <div
          className="row"
          style={{ gap: 10, fontSize: 12, color: "var(--text-2)" }}
        >
          <Icon name="warning" size={14} />
          <span>
            This event will be created in{" "}
            <b style={{ color: "var(--gold)" }}>DISABLED</b> state. Enable it
            from the Events page when ready.
          </span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <div className="bb-card tight">
          <div className="row" style={{ marginBottom: 12 }}>
            <h4
              style={{
                margin: 0,
                fontSize: 13,
                fontWeight: 700,
                color: "var(--text-2)",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              Event Details
            </h4>
            <div className="spacer" />
            <a
              className="link muted"
              style={{ fontSize: 12, cursor: "pointer", color: "var(--coral)" }}
              onClick={() => setStep(1)}
            >
              Edit
            </a>
          </div>
          <div className="col" style={{ gap: 8, fontSize: 13 }}>
            <ReviewRow label="Name" value={details.name} />
            <ReviewRow
              label="Description"
              value={details.description || <i className="muted">None</i>}
            />
            <ReviewRow label="Rounds" value={details.rounds} />
            <ReviewRow
              label="Banner"
              value={
                <span
                  style={{
                    display: "inline-block",
                    width: 18,
                    height: 18,
                    borderRadius: 4,
                    background: details.color,
                    verticalAlign: "middle",
                  }}
                />
              }
            />
          </div>
        </div>

        <div className="bb-card tight">
          <div className="row" style={{ marginBottom: 12 }}>
            <h4
              style={{
                margin: 0,
                fontSize: 13,
                fontWeight: 700,
                color: "var(--text-2)",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              Player Fields ({fields.length})
            </h4>
            <div className="spacer" />
            <a
              className="link muted"
              style={{ fontSize: 12, cursor: "pointer", color: "var(--coral)" }}
              onClick={() => setStep(3)}
            >
              Edit
            </a>
          </div>
          <div className="col" style={{ gap: 6 }}>
            {fields.map((f, i) => (
              <div key={i} className="row" style={{ fontSize: 13 }}>
                <span style={{ flex: 1 }}>{f.name}</span>
                <span
                  className="muted"
                  style={{ fontSize: 12, marginRight: 10 }}
                >
                  {f.type}
                </span>
                {f.required && (
                  <span
                    className="badge"
                    style={{
                      background: "rgba(236,87,81,0.16)",
                      color: "var(--coral)",
                    }}
                  >
                    Required
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bb-card tight">
        <div className="row" style={{ marginBottom: 12 }}>
          <h4
            style={{
              margin: 0,
              fontSize: 13,
              fontWeight: 700,
              color: "var(--text-2)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            Rounds & Criteria
          </h4>
          <div className="spacer" />
          <a
            className="link muted"
            style={{ fontSize: 12, cursor: "pointer", color: "var(--coral)" }}
            onClick={() => setStep(2)}
          >
            Edit
          </a>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 10,
          }}
        >
          {roundConfig.map((r, i) => (
            <div
              key={i}
              style={{
                padding: 12,
                background: "var(--surface-soft)",
                borderRadius: 10,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                {r.name}
              </div>
              <div className="col" style={{ gap: 4 }}>
                {r.criteria.map((c, j) => (
                  <div
                    key={j}
                    className="row"
                    style={{ fontSize: 12, color: "var(--text-2)" }}
                  >
                    <span style={{ flex: 1 }}>· {c.name}</span>
                    <span className="muted">{c.max}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ReviewRow({ label, value }) {
  return (
    <div className="row">
      <span className="muted" style={{ width: 100 }}>
        {label}
      </span>
      <span style={{ flex: 1 }}>{value}</span>
    </div>
  );
}

window.EventCreateScreen = EventCreateScreen;
