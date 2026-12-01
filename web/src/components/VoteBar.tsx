import { ArrowBigDown, ArrowBigUp } from "lucide-react";
import { compact } from "./ui.tsx";

export function VoteBar({
  score,
  value,
  onVote,
  horizontal = false,
}: {
  score: number;
  value: number;
  onVote: (next: number) => void;
  horizontal?: boolean;
}) {
  const color = value === 1 ? "var(--color-accent)" : value === -1 ? "var(--color-purple)" : "var(--color-text)";
  return (
    <div
      className={`flex ${horizontal ? "flex-row rounded-full px-1 py-0.5 bg-[var(--color-surface-2)]" : "flex-col"} items-center gap-0.5 select-none`}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        onClick={() => onVote(value === 1 ? 0 : 1)}
        aria-label="Votar a favor"
        aria-pressed={value === 1}
        className="p-0.5 rounded-md text-[var(--color-muted)] hover:text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)] transition"
      >
        <ArrowBigUp size={20} fill={value === 1 ? "var(--color-accent)" : "none"} color={value === 1 ? "var(--color-accent)" : "currentColor"} />
      </button>
      <span className="text-xs font-bold min-w-6 text-center tabular-nums" style={{ color }}>
        {compact(score)}
      </span>
      <button
        onClick={() => onVote(value === -1 ? 0 : -1)}
        aria-label="Votar en contra"
        aria-pressed={value === -1}
        className="p-0.5 rounded-md text-[var(--color-muted)] hover:text-[var(--color-purple)] hover:bg-[rgb(189_147_249/0.14)] transition"
      >
        <ArrowBigDown size={20} fill={value === -1 ? "var(--color-purple)" : "none"} color={value === -1 ? "var(--color-purple)" : "currentColor"} />
      </button>
    </div>
  );
}
