"use client";

import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/icons";
import { Toggle } from "@/components/ui/toggle";
import { useToast } from "@/components/ui/toast";

interface Admin {
  id: string;
  role: string;
  name: string;
}

interface Criterion {
  id?: string;
  name: string;
  maxScore: string;
}
interface RoundConfig {
  id?: string;
  name: string;
  criteria: Criterion[];
}
interface FieldDef {
  id?: string;
  fieldName: string;
  fieldType: "text" | "email" | "number" | "url";
  isRequired: boolean;
  isPrimary: boolean;
  showInTable: boolean;
  isSortDefault: boolean;
  sortDirection: "asc" | "desc";
}
interface JudgeDef {
  id?: string;
  name: string;
}

const BANNER_COLORS = [
  "#c0392b",
  "#e67e22",
  "#f1c40f",
  "#27ae60",
  "#2980b9",
  "#8e44ad",
  "#2c3e50",
  "#1abc9c",
];
const FIELD_TYPES = ["text", "email", "number", "url"] as const;

const DEFAULT_FIELDS: FieldDef[] = [
  {
    fieldName: "Full Name",
    fieldType: "text",
    isRequired: true,
    isPrimary: false,
    showInTable: true,
    isSortDefault: false,
    sortDirection: "asc",
  },
  {
    fieldName: "Email",
    fieldType: "email",
    isRequired: true,
    isPrimary: false,
    showInTable: true,
    isSortDefault: false,
    sortDirection: "asc",
  },
  {
    fieldName: "Display Name",
    fieldType: "text",
    isRequired: true,
    isPrimary: true,
    showInTable: true,
    isSortDefault: false,
    sortDirection: "asc",
  },
];

interface InitialEvent {
  id: string;
  name: string;
  description: string | null;
  banner_color: string;
  rounds_connected: boolean;
  connected_rounds_advance_count: number | null;
  rounds: Array<{
    id: string;
    name: string;
    order_index: number;
    scoring_criteria: Array<{
      id: string;
      name: string;
      max_score: number | null;
      order_index: number;
    }>;
  }>;
  field_defs: Array<{
    id: string;
    field_name: string;
    field_type: string;
    is_required: boolean;
    is_primary: boolean;
    show_in_table: boolean;
    is_sort_default: boolean;
    sort_default_direction: string;
    order_index: number;
  }>;
  judges: Array<{ id: string; name: string; order_index: number }>;
}

interface Props {
  admin: Admin;
  mode: "create" | "edit";
  eventId?: string;
  initialEvent?: InitialEvent;
}

export function EventCreateClient({
  admin,
  mode,
  eventId,
  initialEvent,
}: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const sortedRounds =
    initialEvent?.rounds.sort((a, b) => a.order_index - b.order_index) ?? [];

  // Step 1
  const [name, setName] = useState(initialEvent?.name ?? "");
  const [description, setDescription] = useState(
    initialEvent?.description ?? "",
  );
  const [bannerColor, setBannerColor] = useState(
    initialEvent?.banner_color ?? "#c0392b",
  );
  const [numRounds, setNumRounds] = useState(sortedRounds.length || 1);
  const [roundsConnected, setRoundsConnected] = useState(
    initialEvent?.rounds_connected ?? false,
  );
  const [advanceCount, setAdvanceCount] = useState(
    initialEvent?.connected_rounds_advance_count ?? 3,
  );

  // Step 2
  const [rounds, setRounds] = useState<RoundConfig[]>(
    sortedRounds.length > 0
      ? sortedRounds.map((r) => ({
          id: r.id,
          name: r.name,
          criteria: r.scoring_criteria
            .sort((a, b) => a.order_index - b.order_index)
            .map((c) => ({
              id: c.id,
              name: c.name,
              maxScore: c.max_score?.toString() ?? "",
            })),
        }))
      : [{ name: "", criteria: [{ name: "", maxScore: "" }] }],
  );

  // Judges
  const [judges, setJudges] = useState<JudgeDef[]>(
    initialEvent?.judges
      ? initialEvent.judges
          .sort((a, b) => a.order_index - b.order_index)
          .map((j) => ({ id: j.id, name: j.name }))
      : [],
  );

  // Step 3
  const [fields, setFields] = useState<FieldDef[]>(
    initialEvent?.field_defs && initialEvent.field_defs.length > 0
      ? initialEvent.field_defs
          .sort((a, b) => a.order_index - b.order_index)
          .map((f) => ({
            id: f.id,
            fieldName: f.field_name,
            fieldType: f.field_type as "text" | "email" | "number" | "url",
            isRequired: f.is_required,
            isPrimary: f.is_primary,
            showInTable: f.show_in_table ?? true,
            isSortDefault: f.is_sort_default ?? false,
            sortDirection:
              (f.sort_default_direction as "asc" | "desc") ?? "asc",
          }))
      : [...DEFAULT_FIELDS],
  );

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validateStep1() {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "This field is required.";
    if (numRounds < 1) errs.numRounds = "Value must be between 1 and 20.";
    if (roundsConnected && (!advanceCount || advanceCount < 1))
      errs.advanceCount = "Value must be at least 1.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function validateStep2() {
    const errs: Record<string, string> = {};
    rounds.forEach((r, i) => {
      if (!r.name.trim()) errs[`round_${i}`] = "This field is required.";
      if (r.criteria.length === 0)
        errs[`criteria_${i}`] = "At least 1 criterion required.";
      r.criteria.forEach((c, j) => {
        if (!c.name.trim()) errs[`crit_${i}_${j}`] = "This field is required.";
      });
    });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function validateStep3() {
    const errs: Record<string, string> = {};
    fields.forEach((f, i) => {
      if (!f.fieldName.trim()) errs[`field_${i}`] = "This field is required.";
    });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function goToStep(n: number) {
    if (n === 2 && !validateStep1()) return;
    if (n === 3 && !validateStep2()) return;
    if (n === 4 && !validateStep3()) return;
    // Sync round count from step 1 to step 2
    if (n === 2) {
      const current = rounds.slice(0, numRounds);
      while (current.length < numRounds)
        current.push({ name: "", criteria: [{ name: "", maxScore: "" }] });
      setRounds(current);
    }
    setStep(n);
  }

  function updateRound(i: number, key: string, val: string) {
    setRounds((prev) =>
      prev.map((r, idx) => (idx === i ? { ...r, [key]: val } : r)),
    );
  }

  function addCriterion(i: number) {
    setRounds((prev) =>
      prev.map((r, idx) =>
        idx === i
          ? { ...r, criteria: [...r.criteria, { name: "", maxScore: "" }] }
          : r,
      ),
    );
  }

  function removeCriterion(i: number, j: number) {
    setRounds((prev) =>
      prev.map((r, idx) =>
        idx === i
          ? { ...r, criteria: r.criteria.filter((_, ci) => ci !== j) }
          : r,
      ),
    );
  }

  function updateCriterion(i: number, j: number, key: string, val: string) {
    setRounds((prev) =>
      prev.map((r, ri) =>
        ri === i
          ? {
              ...r,
              criteria: r.criteria.map((c, ci) =>
                ci === j ? { ...c, [key]: val } : c,
              ),
            }
          : r,
      ),
    );
  }

  function addField() {
    setFields((prev) => [
      ...prev,
      {
        fieldName: "",
        fieldType: "text",
        isRequired: false,
        isPrimary: false,
        showInTable: true,
        isSortDefault: false,
        sortDirection: "asc",
      },
    ]);
  }

  function setPrimaryField(i: number) {
    setFields((prev) => prev.map((f, idx) => ({ ...f, isPrimary: idx === i })));
  }

  function setSortDefaultField(i: number) {
    setFields((prev) =>
      prev.map((f, idx) => ({
        ...f,
        isSortDefault: idx === i ? !f.isSortDefault : false,
      })),
    );
  }

  function removeField(i: number) {
    setFields((prev) => prev.filter((_, idx) => idx !== i));
  }

  function updateField(i: number, key: string, val: string | boolean) {
    setFields((prev) =>
      prev.map((f, idx) => (idx === i ? { ...f, [key]: val } : f)),
    );
  }

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        bannerColor,
        rounds,
        fields,
        roundsConnected,
        advanceCount: roundsConnected ? advanceCount : null,
        judges: judges.filter((j) => j.name.trim()),
      };

      if (mode === "edit" && eventId) {
        const res = await fetch(`/api/events/${eventId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok)
          throw new Error((await res.json()).error ?? "Failed to update event");
        toast("Event updated!");
        router.push(`/events/${eventId}`);
      } else {
        const res = await fetch("/api/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok)
          throw new Error((await res.json()).error ?? "Failed to create event");
        const { id } = await res.json();
        toast("Event created successfully!");
        router.push(`/events/${id}`);
      }
    } catch (err) {
      toast(
        err instanceof Error ? err.message : `Failed to ${mode} event`,
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="col"
      style={{ gap: 24, maxWidth: 760, margin: "0 auto", width: "100%" }}
    >
      {/* Step indicator */}
      <div className="steps">
        {[
          { n: 1, label: "Event Details" },
          { n: 2, label: "Round Config" },
          { n: 3, label: "Participant Fields" },
          { n: 4, label: "Review" },
        ].map((s, i, arr) => (
          <Fragment key={s.n}>
            <div
              className={`step${step === s.n ? " active" : step > s.n ? " done" : ""}`}
            >
              <span className="num">{step > s.n ? "✓" : s.n}</span>
              <span className="lbl">{s.label}</span>
            </div>
            {i < arr.length - 1 && (
              <div className={`bar${step > s.n ? " done" : ""}`} />
            )}
          </Fragment>
        ))}
      </div>

      {/* Step 1 */}
      {step === 1 && (
        <div className="bb-card col" style={{ gap: 18 }}>
          <h3 style={{ margin: 0 }}>Event Details</h3>
          <div className="field">
            <label>
              Event Name <span className="req">*</span>
            </label>
            <input
              className={`input${errors.name ? " invalid" : ""}`}
              placeholder="e.g. Global Innovation Challenge 2026"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {errors.name && <span className="err">{errors.name}</span>}
          </div>
          <div className="field">
            <label>Description</label>
            <textarea
              className="input"
              rows={4}
              placeholder="Describe this event..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Banner Color</label>
            <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
              {BANNER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`swatch${bannerColor === c ? " active" : ""}`}
                  style={{ background: c }}
                  onClick={() => setBannerColor(c)}
                />
              ))}
              <input
                type="color"
                value={bannerColor}
                onChange={(e) => setBannerColor(e.target.value)}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  border: "none",
                  cursor: "pointer",
                  background: "none",
                }}
              />
            </div>
          </div>
          <div className="field">
            <label>
              Number of Rounds <span className="req">*</span>
            </label>
            <input
              className={`input${errors.numRounds ? " invalid" : ""}`}
              type="number"
              min={1}
              max={20}
              value={numRounds}
              onChange={(e) => setNumRounds(parseInt(e.target.value) || 1)}
              style={{ maxWidth: 160 }}
            />
            {errors.numRounds && (
              <span className="err">{errors.numRounds}</span>
            )}
          </div>
          <div
            style={{
              padding: "14px 16px",
              background: "var(--surface-soft)",
              borderRadius: 12,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div className="row" style={{ gap: 12, alignItems: "flex-start" }}>
              <Toggle checked={roundsConnected} onChange={setRoundsConnected} />
              <div>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: "var(--text)",
                  }}
                >
                  Connected Rounds
                </div>
                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: 12,
                    color: "var(--text-3)",
                    lineHeight: 1.55,
                  }}
                >
                  Only the top N participants advance from each round to the next.
                  Participants tied at position N all advance. Final standings are
                  determined by total score across all rounds.
                </p>
              </div>
            </div>
            {roundsConnected && (
              <div className="field" style={{ margin: 0, paddingLeft: 44 }}>
                <label style={{ fontSize: 12 }}>
                  Participants advancing per round <span className="req">*</span>
                </label>
                <input
                  className={`input${errors.advanceCount ? " invalid" : ""}`}
                  type="number"
                  min={1}
                  value={advanceCount}
                  onChange={(e) =>
                    setAdvanceCount(parseInt(e.target.value) || 1)
                  }
                  style={{ maxWidth: 120, marginTop: 6 }}
                />
                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: 11,
                    color: "var(--text-mute)",
                    lineHeight: 1.5,
                  }}
                >
                  If multiple participants tie at this position, all tied participants
                  advance.
                </p>
                {errors.advanceCount && (
                  <span className="err">{errors.advanceCount}</span>
                )}
              </div>
            )}
          </div>
          {/* Judges */}
          <div
            style={{
              padding: "14px 16px",
              background: "var(--surface-soft)",
              borderRadius: 12,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div>
              <div
                style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}
              >
                Judges
              </div>
              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: 12,
                  color: "var(--text-3)",
                  lineHeight: 1.55,
                }}
              >
                Add judges for this event. When judges are configured, score
                entry shows a per-judge scoring modal. The final score is the
                average of all judge scores.
              </p>
            </div>
            {judges.map((j, i) => (
              <div key={i} className="row" style={{ gap: 8 }}>
                <input
                  className="input"
                  placeholder={`Judge ${i + 1} name`}
                  value={j.name}
                  onChange={(e) =>
                    setJudges((prev) =>
                      prev.map((jj, idx) =>
                        idx === i ? { ...jj, name: e.target.value } : jj,
                      ),
                    )
                  }
                  style={{ flex: 1 }}
                />
                <button
                  className="btn danger sm"
                  type="button"
                  onClick={() =>
                    setJudges((prev) => prev.filter((_, idx) => idx !== i))
                  }
                >
                  <Icon name="x" size={14} />
                </button>
              </div>
            ))}
            <button
              className="btn ghost sm"
              type="button"
              style={{ alignSelf: "flex-start" }}
              onClick={() => setJudges((prev) => [...prev, { name: "" }])}
            >
              <Icon name="plus" size={14} /> Add Judge
            </button>
          </div>

          <div className="row" style={{ justifyContent: "flex-end" }}>
            <button className="btn primary" onClick={() => goToStep(2)}>
              Next: Round Configuration <Icon name="arrowR" size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 2 */}
      {step === 2 && (
        <div className="col" style={{ gap: 16 }}>
          <div className="bb-card">
            <h3 style={{ margin: "0 0 6px" }}>Configure Rounds</h3>
            <p style={{ margin: 0, fontSize: 13, color: "var(--text-3)" }}>
              Set up each round and its scoring criteria.
            </p>
          </div>
          {rounds.map((round, i) => (
            <div key={i} className="bb-card col" style={{ gap: 16 }}>
              <div className="field">
                <label>
                  Round {i + 1} Name <span className="req">*</span>
                </label>
                <input
                  className={`input${errors[`round_${i}`] ? " invalid" : ""}`}
                  placeholder="e.g. Building Challenge"
                  value={round.name}
                  onChange={(e) => updateRound(i, "name", e.target.value)}
                />
                {errors[`round_${i}`] && (
                  <span className="err">{errors[`round_${i}`]}</span>
                )}
              </div>
              <div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "var(--text-2)",
                    marginBottom: 10,
                  }}
                >
                  Scoring Criteria
                </div>
                <div className="col" style={{ gap: 8 }}>
                  {round.criteria.map((crit, j) => (
                    <div key={j} className="row" style={{ gap: 10 }}>
                      <input
                        className={`input${errors[`crit_${i}_${j}`] ? " invalid" : ""}`}
                        placeholder="Criterion Name (e.g. Creativity)"
                        value={crit.name}
                        onChange={(e) =>
                          updateCriterion(i, j, "name", e.target.value)
                        }
                        style={{ flex: 2 }}
                      />
                      <input
                        className="input"
                        type="number"
                        placeholder="Max Score"
                        value={crit.maxScore}
                        onChange={(e) =>
                          updateCriterion(i, j, "maxScore", e.target.value)
                        }
                        style={{ flex: 1 }}
                        min={0}
                      />
                      {round.criteria.length > 1 && (
                        <button
                          className="btn danger sm"
                          type="button"
                          onClick={() => removeCriterion(i, j)}
                        >
                          <Icon name="x" size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                  {errors[`criteria_${i}`] && (
                    <span className="err">{errors[`criteria_${i}`]}</span>
                  )}
                </div>
                <button
                  className="btn ghost sm"
                  style={{ marginTop: 10 }}
                  onClick={() => addCriterion(i)}
                >
                  <Icon name="plus" size={14} /> Add Criterion
                </button>
              </div>
            </div>
          ))}
          <div className="row" style={{ justifyContent: "space-between" }}>
            <button className="btn ghost" onClick={() => setStep(1)}>
              <Icon name="chevL" size={16} /> Back
            </button>
            <button className="btn primary" onClick={() => goToStep(3)}>
              Next: Participant Fields <Icon name="arrowR" size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 3 */}
      {step === 3 && (
        <div className="col" style={{ gap: 16 }}>
          <div className="bb-card">
            <h3 style={{ margin: "0 0 6px" }}>Configure Participant Fields</h3>
            <p style={{ margin: 0, fontSize: 13, color: "var(--text-3)" }}>
              Define what information will be collected for each participant.
            </p>
            <div
              style={{
                marginTop: 10,
                padding: "8px 12px",
                background: "var(--surface-soft)",
                borderRadius: 8,
                fontSize: 12,
                color: "var(--text-3)",
              }}
            >
              Participant ID and Created At are always included automatically.
            </div>
          </div>
          <div className="bb-card col" style={{ gap: 12 }}>
            <div
              className="row"
              style={{
                gap: 10,
                fontWeight: 600,
                fontSize: 12,
                color: "var(--text-3)",
                padding: "0 2px",
              }}
            >
              <span style={{ flex: 2 }}>Field Name</span>
              <span style={{ flex: 1 }}>Type</span>
              <span style={{ width: 70, textAlign: "center" }}>Required</span>
              <span
                style={{ width: 70, textAlign: "center" }}
                title="Show this field as a column in all participant tables"
              >
                Table
              </span>
              <span
                style={{ width: 70, textAlign: "center" }}
                title="The primary field is used as the participant's display name in tables and logs"
              >
                Primary ★
              </span>
              <span
                style={{ width: 90, textAlign: "center" }}
                title="Default sort order for the participant list in the score board"
              >
                Sort ↕
              </span>
              <span style={{ width: 36 }}></span>
            </div>
            {fields.map((field, i) => (
              <div
                key={i}
                className="row"
                style={{ gap: 10, alignItems: "center" }}
              >
                <input
                  className={`input${errors[`field_${i}`] ? " invalid" : ""}`}
                  placeholder="Field Name"
                  value={field.fieldName}
                  onChange={(e) => updateField(i, "fieldName", e.target.value)}
                  style={{ flex: 2 }}
                />
                <select
                  className="select"
                  value={field.fieldType}
                  onChange={(e) => updateField(i, "fieldType", e.target.value)}
                  style={{ flex: 1 }}
                >
                  {FIELD_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </option>
                  ))}
                </select>
                <div
                  style={{
                    width: 70,
                    display: "flex",
                    justifyContent: "center",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={field.isRequired}
                    onChange={(e) =>
                      updateField(i, "isRequired", e.target.checked)
                    }
                  />
                </div>
                <div
                  style={{
                    width: 70,
                    display: "flex",
                    justifyContent: "center",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={field.showInTable}
                    onChange={(e) =>
                      updateField(i, "showInTable", e.target.checked)
                    }
                  />
                </div>
                <div
                  style={{
                    width: 70,
                    display: "flex",
                    justifyContent: "center",
                  }}
                >
                  <button
                    type="button"
                    title={
                      field.isPrimary
                        ? "Primary display field"
                        : "Set as primary display field"
                    }
                    onClick={() => setPrimaryField(i)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: 4,
                      fontSize: 18,
                      lineHeight: 1,
                      color: field.isPrimary
                        ? "var(--gold, #f5b945)"
                        : "var(--text-mute)",
                      transition: "color 0.15s",
                    }}
                  >
                    ★
                  </button>
                </div>
                <div
                  style={{
                    width: 90,
                    display: "flex",
                    justifyContent: "center",
                    gap: 2,
                  }}
                >
                  <button
                    type="button"
                    title={
                      field.isSortDefault
                        ? "Remove default sort"
                        : "Set as default sort field"
                    }
                    onClick={() => setSortDefaultField(i)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: 4,
                      fontSize: 16,
                      lineHeight: 1,
                      color: field.isSortDefault
                        ? "var(--sky, #7ab8e6)"
                        : "var(--text-mute)",
                      transition: "color 0.15s",
                    }}
                  >
                    ↕
                  </button>
                  {field.isSortDefault && (
                    <button
                      type="button"
                      title={`Sort direction: click to switch to ${field.sortDirection === "asc" ? "descending" : "ascending"}`}
                      onClick={() =>
                        updateField(
                          i,
                          "sortDirection",
                          field.sortDirection === "asc" ? "desc" : "asc",
                        )
                      }
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: 4,
                        fontSize: 14,
                        lineHeight: 1,
                        color: "var(--sky, #7ab8e6)",
                        transition: "color 0.15s",
                      }}
                    >
                      {field.sortDirection === "asc" ? "↑" : "↓"}
                    </button>
                  )}
                </div>
                {i >= 3 ? (
                  <button
                    className="btn danger sm"
                    type="button"
                    onClick={() => removeField(i)}
                    style={{ width: 36, padding: 0 }}
                  >
                    <Icon name="x" size={14} />
                  </button>
                ) : (
                  <div style={{ width: 36 }} />
                )}
              </div>
            ))}
            <div
              style={{ fontSize: 11, color: "var(--text-mute)", marginTop: 2 }}
            >
              ★ The primary field is shown as the participant&apos;s name in tables,
              score grids, and audit logs.
            </div>
            <button className="btn ghost sm" onClick={addField}>
              <Icon name="plus" size={14} /> Add Field
            </button>
          </div>
          {/* Sample Excel Preview */}
          <div className="bb-card">
            <div
              style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 12 }}
            >
              This is what the bulk upload Excel template will look like:
            </div>
            <div style={{ overflowX: "auto" }}>
              <table className="bb-table">
                <thead>
                  <tr>
                    {fields.map((f, i) => (
                      <th key={i}>{f.fieldName || `Field ${i + 1}`}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {fields.map((_, i) => (
                      <td
                        key={i}
                        style={{ color: "var(--text-3)", fontStyle: "italic" }}
                      >
                        Example {i + 1}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <button className="btn ghost" onClick={() => setStep(2)}>
              <Icon name="chevL" size={16} /> Back
            </button>
            <button className="btn primary" onClick={() => goToStep(4)}>
              Next: Review <Icon name="arrowR" size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 4 - Review */}
      {step === 4 && (
        <div className="col" style={{ gap: 16 }}>
          <div className="bb-card">
            <h3 style={{ margin: "0 0 6px" }}>Review Your Event</h3>
            <p style={{ margin: 0, fontSize: 13, color: "var(--text-3)" }}>
              Double-check everything before creating the event.
            </p>
          </div>
          <div className="bb-card col" style={{ gap: 12 }}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <b>Event Details</b>
              <button className="btn ghost xs" onClick={() => setStep(1)}>
                Edit &rarr;
              </button>
            </div>
            <div style={{ fontSize: 14, color: "var(--text-2)" }}>
              <div>
                <b>Name:</b> {name}
              </div>
              {description && (
                <div style={{ marginTop: 4 }}>
                  <b>Description:</b> {description}
                </div>
              )}
              <div
                style={{
                  marginTop: 4,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <b>Color:</b>
                <span
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 4,
                    background: bannerColor,
                    display: "inline-block",
                  }}
                />
                {bannerColor}
              </div>
              <div style={{ marginTop: 4 }}>
                <b>Rounds:</b> {numRounds}
              </div>
              <div style={{ marginTop: 4 }}>
                <b>Mode:</b>{" "}
                {roundsConnected ? (
                  <>
                    Connected Rounds — top <b>{advanceCount}</b> participants advance
                    per round
                  </>
                ) : (
                  "Independent Rounds"
                )}
              </div>
              <div style={{ marginTop: 4 }}>
                <b>Judges:</b>{" "}
                {judges.filter((j) => j.name.trim()).length > 0 ? (
                  judges
                    .filter((j) => j.name.trim())
                    .map((j) => j.name)
                    .join(", ")
                ) : (
                  <span style={{ color: "var(--text-3)" }}>
                    None (direct score entry)
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="bb-card col" style={{ gap: 12 }}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <b>Rounds &amp; Criteria</b>
              <button className="btn ghost xs" onClick={() => setStep(2)}>
                Edit &rarr;
              </button>
            </div>
            {rounds.map((r, i) => (
              <div key={i} style={{ fontSize: 14 }}>
                <div style={{ fontWeight: 600 }}>
                  Round {i + 1}: {r.name}
                </div>
                <ul
                  style={{
                    margin: "4px 0 0 16px",
                    padding: 0,
                    color: "var(--text-3)",
                    fontSize: 13,
                  }}
                >
                  {r.criteria.map((c, j) => (
                    <li key={j}>
                      {c.name}
                      {c.maxScore ? ` (max: ${c.maxScore})` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="bb-card col" style={{ gap: 12 }}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <b>Participant Fields</b>
              <button className="btn ghost xs" onClick={() => setStep(3)}>
                Edit &rarr;
              </button>
            </div>
            <table className="bb-table">
              <thead>
                <tr>
                  <th>Field Name</th>
                  <th>Type</th>
                  <th>Required</th>
                  <th>Table</th>
                  <th>Primary</th>
                  <th>Default Sort</th>
                </tr>
              </thead>
              <tbody>
                {fields.map((f, i) => (
                  <tr key={i}>
                    <td>{f.fieldName}</td>
                    <td>{f.fieldType}</td>
                    <td>{f.isRequired ? "✓" : "—"}</td>
                    <td>{f.showInTable ? "✓" : "—"}</td>
                    <td style={{ color: "var(--gold, #f5b945)" }}>
                      {f.isPrimary ? "★" : "—"}
                    </td>
                    <td style={{ color: "var(--sky, #7ab8e6)" }}>
                      {f.isSortDefault
                        ? `↕ ${f.sortDirection === "asc" ? "A → Z" : "Z → A"}`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div
            style={{
              padding: "12px 16px",
              background: "rgba(107,206,77,0.1)",
              borderRadius: 10,
              fontSize: 13,
              color: "var(--voxel)",
              border: "1px solid rgba(107,206,77,0.2)",
            }}
          >
            <Icon name="info" size={14} /> This event will be created in{" "}
            <b>DISABLED</b> state. Enable it from the Events page when ready.
          </div>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <button className="btn ghost" onClick={() => setStep(3)}>
              <Icon name="chevL" size={16} /> Back
            </button>
            <button
              className="btn primary"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                mode === "edit" ? (
                  "Saving…"
                ) : (
                  "Creating…"
                )
              ) : (
                <>
                  <Icon name="check" size={16} />{" "}
                  {mode === "edit" ? "Save Changes" : "Create Event"}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
