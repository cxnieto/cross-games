import { useState, type ReactNode, type InputHTMLAttributes, type ButtonHTMLAttributes } from "react";
import { mediaUrl } from "../lib/api.ts";

export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="w-full max-w-md mx-auto p-8 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-2xl shadow-black/40">
      {children}
    </div>
  );
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}

export function Field({ label, hint, ...props }: FieldProps) {
  return (
    <label className="block mb-4">
      <span className="block mb-1.5 text-sm font-medium text-[var(--color-muted)]">{label}</span>
      <input
        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text)] placeholder:text-[var(--color-comment)] outline-none transition focus:border-[var(--color-purple)] focus:ring-4 focus:ring-[rgb(189_147_249/0.15)]"
        {...props}
      />
      {hint && <span className="block mt-1 text-xs text-[var(--color-muted)]">{hint}</span>}
    </label>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "ghost" | "soft";
  block?: boolean;
}

const VARIANTS = {
  primary: "bg-[var(--color-accent-fill)] text-white hover:bg-[var(--color-accent-strong)] shadow-[0_8px_24px_-10px_rgb(255_85_85/0.8)]",
  soft: "bg-[var(--color-surface-2)] text-[var(--color-text)] hover:bg-[var(--color-surface-3)] border border-[var(--color-border)]",
  ghost: "text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)]",
};

export function Button({ children, variant = "primary", block = true, className = "", ...props }: ButtonProps) {
  return (
    <button
      className={`${block ? "w-full" : ""} inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Alert({ kind, children }: { kind: "error" | "success"; children: ReactNode }) {
  const cls =
    kind === "error"
      ? "bg-[rgb(255_85_85/0.12)] text-[#ff8a8a] border-[rgb(255_85_85/0.35)]"
      : "bg-[rgb(80_250_123/0.1)] text-[var(--color-green)] border-[rgb(80_250_123/0.3)]";
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`mb-4 px-3.5 py-2.5 rounded-xl text-sm font-medium border ${cls}`}>
      {children}
    </div>
  );
}

const GRADIENTS = [
  ["#ff5555", "#bd93f9"],
  ["#8be9fd", "#6272a4"],
  ["#50fa7b", "#3a7d6b"],
  ["#ffb86c", "#ff5555"],
  ["#bd93f9", "#ff79c6"],
  ["#ff79c6", "#ffb86c"],
  ["#6272a4", "#8be9fd"],
  ["#f1fa8c", "#50fa7b"],
];

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function gradientFor(seed: string, angle = 135): string {
  const [a, b] = GRADIENTS[hashString(seed) % GRADIENTS.length]!;
  return `linear-gradient(${angle}deg, ${a}, ${b})`;
}

const SIZES = { xs: "w-6 h-6 text-[10px]", sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm", lg: "w-14 h-14 text-lg", xl: "w-28 h-28 text-4xl" };

export function Avatar({
  url,
  name,
  size = "md",
  online,
  ring = false,
}: {
  url?: string | null;
  name: string;
  size?: keyof typeof SIZES;
  online?: boolean;
  ring?: boolean;
}) {
  const ringCls = ring ? "ring-4 ring-[var(--color-bg)]" : "";
  return (
    <span className={`relative inline-flex shrink-0 ${SIZES[size]}`}>
      {url ? (
        <img src={mediaUrl(url)} alt={name} className={`w-full h-full rounded-full object-cover ${ringCls}`} />
      ) : (
        <span
          aria-label={name}
          className={`w-full h-full rounded-full flex items-center justify-center font-bold text-[#15161c] select-none ${ringCls}`}
          style={{ background: gradientFor(name) }}
        >
          {name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "?"}
        </span>
      )}
      {online !== undefined && (
        <span
          className={`absolute bottom-0 right-0 w-1/4 h-1/4 min-w-2.5 min-h-2.5 rounded-full ring-2 ring-[var(--color-surface)] ${online ? "bg-[var(--color-green)]" : "bg-[var(--color-comment)]"}`}
        />
      )}
    </span>
  );
}

export function Flag({ code, className = "" }: { code: string | null | undefined; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!code) return null;
  const c = code.toLowerCase();
  if (failed) {
    return <span title={code.toUpperCase()} className={`inline-flex items-center px-1 rounded text-[10px] font-bold tracking-wide bg-[var(--color-surface-3)] text-[var(--color-muted)] ${className}`}>{code.toUpperCase()}</span>;
  }
  return (
    <img
      onError={() => setFailed(true)}
      src={`https://flagcdn.com/w40/${c}.png`}
      srcSet={`https://flagcdn.com/w80/${c}.png 2x`}
      alt={code.toUpperCase()}
      title={code.toUpperCase()}
      loading="lazy"
      className={`inline-block h-3.5 w-auto rounded-[2px] shadow-sm ${className}`}
    />
  );
}

export function Chip({ children, active = false, onClick }: { children: ReactNode; active?: boolean; onClick?: () => void }) {
  const cls = active
    ? "bg-[var(--color-accent-fill)] text-white border-transparent"
    : "bg-[var(--color-surface-2)] text-[var(--color-muted)] border-[var(--color-border)] hover:text-[var(--color-text)]";
  const Tag = onClick ? "button" : "span";
  return (
    <Tag onClick={onClick} className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border transition ${cls}`}>
      {children}
    </Tag>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">{children}</h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-[var(--color-muted)]">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-[var(--color-surface-2)] ${className}`} />;
}

export function compact(n: number): string {
  return new Intl.NumberFormat("es", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
