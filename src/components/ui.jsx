import { forwardRef, useEffect, useRef } from "react";

export function Card({ className = "", children }) {
  return <section className={`card ${className}`.trim()}>{children}</section>;
}

export function CardHeader({ className = "", children }) {
  return <header className={`card__header ${className}`.trim()}>{children}</header>;
}

export function CardTitle({ className = "", children }) {
  return <h2 className={`card__title ${className}`.trim()}>{children}</h2>;
}

export function CardDescription({ className = "", children }) {
  return <p className={`card__description ${className}`.trim()}>{children}</p>;
}

export function CardContent({ className = "", children }) {
  return <div className={`card__content ${className}`.trim()}>{children}</div>;
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  as = "button",
  ...props
}) {
  const Comp = as;
  return (
    <Comp
      className={`button button--${variant} button--${size} ${className}`.trim()}
      {...props}
    >
      {children}
    </Comp>
  );
}

export const Input = forwardRef(function Input({ className = "", mono = false, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={`input ${mono ? "input--mono" : ""} ${className}`.trim()}
      {...props}
    />
  );
});

export const Textarea = forwardRef(function Textarea(
  { className = "", mono = false, size = "md", ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={`textarea ${mono ? "textarea--mono" : ""} ${size === "lg" ? "textarea--lg" : ""} ${className}`.trim()}
      {...props}
    />
  );
});

export function Select({ className = "", mono = false, children, ...props }) {
  return (
    <select className={`input ${mono ? "input--mono" : ""} ${className}`.trim()} {...props}>
      {children}
    </select>
  );
}

export function Field({ label, hint, htmlFor, children, className = "" }) {
  return (
    <label className={`field ${className}`.trim()} htmlFor={htmlFor}>
      <span className="field__meta">
        <span className="field__label">{label}</span>
        {hint ? <span className="field__hint">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

export function StatGrid({ items, compact = false }) {
  return (
    <div className={`stat-grid ${compact ? "stat-grid--compact" : ""}`.trim()}>
      {items.map((item) => (
        <div className={`stat ${compact ? "stat--compact" : ""}`.trim()} key={item.label}>
          <div className="stat__label">{item.label}</div>
          <div className="stat__value">{item.value}</div>
        </div>
      ))}
    </div>
  );
}

export function Badge({ children, tone = "default" }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

export function Modal({ open, onClose, title, children }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div className="modal" onClick={onClose}>
      <div
        className="modal__panel"
        onClick={(event) => event.stopPropagation()}
        ref={ref}
      >
        <div className="modal__header">
          <h2>{title}</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            关闭
          </Button>
        </div>
        <div className="modal__content">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ title, description }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

export function ArticleSection({ title, children }) {
  return (
    <section className="article-section">
      <h2>{title}</h2>
      <div className="article-section__body">{children}</div>
    </section>
  );
}
