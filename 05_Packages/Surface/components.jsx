import React, { useEffect, useRef, useId } from "react";
import "./tokens.css";
import "./workspace.css";
export function Panel({ title, action, children, className = "" }) {
  return (
    <section className={"panel " + className}>
      {title && (
        <div className="row">
          <h2>{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function Status({ tone = "", children }) {
  return <span className={"status " + tone}>{children}</span>;
}
export function Metrics({ values }) {
  return (
    <dl className="metrics">
      {values.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Modal({ title, onClose, children, kind = "", closeIcon }) {
  const ref = useRef(null),
    id = useId();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    el.querySelector("input")?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={kind}
      aria-labelledby={id}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-body">
        <div className="row">
          <h2 id={id}>{title}</h2>
          <button className="icon" aria-label="Close" onClick={onClose}>
            {closeIcon || "×"}
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Navigation({ links, current, onSelect, compact }) {
  return (
    <nav aria-label="Workspace">
      {links.map(([name, Icon, hint]) => (
        <button
          key={name}
          aria-label={name}
          title={compact ? name : undefined}
          aria-current={name === current ? "page" : undefined}
          onClick={() => onSelect(name)}
        >
          <Icon />
          {!compact && (
            <>
              {name}
              {hint && <small>{hint}</small>}
            </>
          )}
        </button>
      ))}
    </nav>
  );
}
