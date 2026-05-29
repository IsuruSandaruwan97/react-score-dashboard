// Custom dropdown + number input components for BLOCKBOARD

function BBSelect({
  value,
  onChange,
  options,
  placeholder,
  width,
  style,
  sm,
  disabled,
}) {
  // options can be [{value, label, color, swatch, hint}] or [string]
  const norm = options.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o,
  );
  const [open, setOpen] = React.useState(false);
  const [hover, setHover] = React.useState(-1);
  const wrapRef = React.useRef();
  const menuRef = React.useRef();

  const current = norm.find((o) => o.value === value);

  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target))
        setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setHover((h) => Math.min(norm.length - 1, h + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setHover((h) => Math.max(0, h - 1));
      } else if (e.key === "Enter" && hover >= 0) {
        onChange(norm[hover].value);
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, hover, norm, onChange]);

  React.useEffect(() => {
    if (open) setHover(norm.findIndex((o) => o.value === value));
  }, [open]);

  return (
    <div
      ref={wrapRef}
      className={
        "bbsel " +
        (open ? "open " : "") +
        (sm ? "sm " : "") +
        (disabled ? "disabled " : "")
      }
      style={{ width, ...style }}
    >
      <button
        type="button"
        className="bbsel-trigger"
        onClick={() => !disabled && setOpen(!open)}
      >
        {current?.swatch && (
          <span
            className="bbsel-swatch"
            style={{ background: current.swatch }}
          />
        )}
        <span className="bbsel-value">
          {current ? (
            current.label
          ) : (
            <span className="muted">{placeholder || "Select…"}</span>
          )}
        </span>
        <Icon name="chevD" size={14} className="bbsel-caret" />
      </button>
      {open && (
        <div ref={menuRef} className="bbsel-menu">
          {norm.map((o, i) => (
            <button
              key={o.value}
              type="button"
              className={
                "bbsel-opt " +
                (o.value === value ? "selected " : "") +
                (i === hover ? "hover " : "")
              }
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
              onMouseEnter={() => setHover(i)}
            >
              {o.swatch && (
                <span
                  className="bbsel-swatch"
                  style={{ background: o.swatch }}
                />
              )}
              <span style={{ flex: 1, textAlign: "left" }}>
                {o.label}
                {o.hint && (
                  <span
                    className="muted"
                    style={{ fontSize: 11, marginLeft: 6 }}
                  >
                    {o.hint}
                  </span>
                )}
              </span>
              {o.value === value && <Icon name="check" size={14} />}
            </button>
          ))}
        </div>
      )}
      <style>{`
        .bbsel { position: relative; display: inline-block; }
        .bbsel.disabled { opacity: 0.5; pointer-events: none; }
        .bbsel-trigger {
          width: 100%;
          display: flex; align-items: center; gap: 8px;
          background: var(--surface);
          border: 1px solid var(--border-strong);
          color: var(--text);
          padding: 11px 14px;
          border-radius: 11px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: border 0.15s, background 0.15s;
        }
        .bbsel.sm .bbsel-trigger {
          padding: 7px 12px;
          font-size: 12.5px;
          border-radius: 9px;
        }
        .bbsel-trigger:hover { background: var(--surface-2); }
        .bbsel.open .bbsel-trigger {
          border-color: var(--coral);
          background: var(--surface-2);
        }
        .bbsel-value { flex: 1; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .bbsel-caret { color: var(--text-3); transition: transform 0.2s; flex-shrink: 0; }
        .bbsel.open .bbsel-caret { transform: rotate(180deg); color: var(--coral); }
        .bbsel-swatch {
          width: 14px; height: 14px; border-radius: 4px;
          flex-shrink: 0;
          box-shadow: inset 0 -2px 0 rgba(0,0,0,0.15);
        }
        .bbsel-menu {
          position: absolute;
          top: calc(100% + 6px);
          left: 0; right: 0;
          background: #1a0a0c;
          border: 1px solid var(--border-strong);
          border-radius: 12px;
          padding: 5px;
          z-index: 100;
          box-shadow: 0 16px 32px -12px rgba(0,0,0,0.55), 0 4px 8px -4px rgba(0,0,0,0.4);
          max-height: 280px;
          overflow-y: auto;
          animation: bbsel-in 0.14s ease;
        }
        @keyframes bbsel-in {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .bbsel-opt {
          width: 100%;
          display: flex; align-items: center; gap: 10px;
          padding: 9px 11px;
          border-radius: 8px;
          font-size: 13.5px;
          font-weight: 500;
          color: var(--text-2);
          background: transparent;
          cursor: pointer;
          text-align: left;
          transition: background 0.12s, color 0.12s;
        }
        .bbsel-opt.hover { background: var(--surface-2); color: var(--text); }
        .bbsel-opt.selected { color: var(--coral); }
        .bbsel-opt.selected.hover { color: var(--coral); background: rgba(236,87,81,0.1); }
        .bbsel-menu::-webkit-scrollbar { width: 6px; }
        .bbsel-menu::-webkit-scrollbar-thumb { background: var(--surface-2); border-radius: 3px; }
      `}</style>
    </div>
  );
}

function BBNumber({
  value,
  onChange,
  min = 0,
  max = 9999,
  step = 1,
  width,
  style,
  disabled,
  invalid,
}) {
  const v = Number(value) || 0;
  const dec = () => onChange(Math.max(min, v - step));
  const inc = () => onChange(Math.min(max, v + step));
  const atMin = v <= min;
  const atMax = v >= max;
  const onInput = (e) => {
    const n = e.target.value === "" ? "" : Number(e.target.value);
    if (n === "") {
      onChange(min);
      return;
    }
    if (Number.isNaN(n)) return;
    onChange(Math.max(min, Math.min(max, n)));
  };

  return (
    <div
      className={
        "bbnum " + (disabled ? "disabled " : "") + (invalid ? "invalid " : "")
      }
      style={{ width, ...style }}
    >
      <button
        type="button"
        className="bbnum-btn"
        onClick={dec}
        disabled={atMin || disabled}
        aria-label="Decrement"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          <path d="M5 12h14" />
        </svg>
      </button>
      <input
        className="bbnum-input"
        type="text"
        inputMode="numeric"
        value={v}
        onChange={onInput}
        disabled={disabled}
      />
      <button
        type="button"
        className="bbnum-btn"
        onClick={inc}
        disabled={atMax || disabled}
        aria-label="Increment"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
      <style>{`
        .bbnum {
          display: inline-flex; align-items: stretch;
          background: var(--surface);
          border: 1px solid var(--border-strong);
          border-radius: 11px;
          overflow: hidden;
          transition: border 0.15s;
          width: 100%;
        }
        .bbnum.invalid { border-color: var(--coral); }
        .bbnum:focus-within { border-color: var(--coral); }
        .bbnum.disabled { opacity: 0.5; pointer-events: none; }
        .bbnum-btn {
          width: 38px;
          display: grid; place-items: center;
          background: transparent;
          color: var(--text-2);
          cursor: pointer;
          transition: background 0.12s, color 0.12s;
        }
        .bbnum-btn:hover:not(:disabled) { background: var(--surface-2); color: var(--coral); }
        .bbnum-btn:disabled { color: var(--text-mute); cursor: not-allowed; }
        .bbnum-btn:first-child { border-right: 1px solid var(--border); }
        .bbnum-btn:last-child { border-left: 1px solid var(--border); }
        .bbnum-input {
          flex: 1; min-width: 0;
          background: transparent;
          border: 0; outline: 0;
          color: var(--text);
          text-align: center;
          font-size: 14px;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          padding: 0 4px;
        }
        /* hide native spinners */
        .bbnum-input::-webkit-outer-spin-button,
        .bbnum-input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
      `}</style>
    </div>
  );
}

window.BBSelect = BBSelect;
window.BBNumber = BBNumber;
