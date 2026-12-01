import { useEffect, useState } from "react";
import { Flame, Gamepad2, UserPlus, Check } from "lucide-react";
import { api } from "../lib/api.ts";
import type { Explore } from "../lib/explore.ts";
import type { Forum } from "../lib/forum.ts";
import { Avatar, Flag, SectionTitle, Skeleton, compact, gradientFor } from "./ui.tsx";

export function ExplorePanel({ onOpenForum, onOpenProfile }: { onOpenForum: (f: Forum) => void; onOpenProfile: (nickname: string) => void }) {
  const [data, setData] = useState<Explore | null>(null);
  const [sent, setSent] = useState<Set<string>>(new Set());

  useEffect(() => {
    api.get<Explore>("/explore").then(setData).catch(() => setData(null));
  }, []);

  async function addFriend(nickname: string) {
    setSent((s) => new Set(s).add(nickname));
    try {
      await api.post("/friends/request", { nickname });
    } catch {
      setSent((s) => {
        const n = new Set(s);
        n.delete(nickname);
        return n;
      });
    }
  }

  if (!data) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-64" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="p-4 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
        <SectionTitle><span className="inline-flex items-center gap-1.5"><Flame size={14} className="text-[var(--color-orange)]" /> Foros en tendencia</span></SectionTitle>
        <ul className="flex flex-col gap-1">
          {data.trendingForums.map((f, i) => (
            <li key={f.id}>
              <button onClick={() => onOpenForum(f)} className="w-full flex items-center gap-3 p-2 -mx-2 rounded-xl hover:bg-[var(--color-surface-2)] text-left transition">
                <span className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center text-sm font-bold text-[#15161c]" style={{ background: gradientFor(f.name) }}>
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium truncate">{f.name}</span>
                  <span className="block text-xs text-[var(--color-muted)]">{compact(f.recent)} hilos esta semana</span>
                </span>
                <Flag code={f.country_code} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {data.playingNow.length > 0 && (
        <section className="p-4 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
          <SectionTitle><span className="inline-flex items-center gap-1.5"><Gamepad2 size={14} className="text-[var(--color-green)]" /> Jugando ahora</span></SectionTitle>
          <ul className="flex flex-col gap-2.5">
            {data.playingNow.slice(0, 6).map((u) => (
              <li key={u.id}>
                <button onClick={() => onOpenProfile(u.nickname)} className="w-full flex items-center gap-3 text-left group">
                  <Avatar name={u.nickname} url={u.avatar_url} size="sm" online />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium truncate group-hover:underline">{u.nickname}</span>
                    <span className="block text-xs text-[var(--color-green)] truncate">{u.playing}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.suggested.length > 0 && (
        <section className="p-4 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
          <SectionTitle>Jugadores sugeridos</SectionTitle>
          <ul className="flex flex-col gap-3">
            {data.suggested.map((u) => (
              <li key={u.id} className="flex items-center gap-3">
                <button onClick={() => onOpenProfile(u.nickname)}>
                  <Avatar name={u.nickname} url={u.avatar_url} size="sm" />
                </button>
                <button onClick={() => onOpenProfile(u.nickname)} className="min-w-0 flex-1 text-left">
                  <span className="flex items-center gap-1.5 text-sm font-medium truncate">{u.nickname} <Flag code={u.country_code} /></span>
                  <span className="block text-xs text-[var(--color-muted)] truncate">{u.games.slice(0, 2).join(" · ")}</span>
                </button>
                <button
                  onClick={() => void addFriend(u.nickname)}
                  disabled={sent.has(u.nickname)}
                  aria-label={`Agregar a ${u.nickname}`}
                  className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center bg-[var(--color-surface-2)] hover:bg-[var(--color-accent)] hover:text-white disabled:bg-[rgb(80_250_123/0.15)] disabled:text-[var(--color-green)] transition"
                >
                  {sent.has(u.nickname) ? <Check size={16} /> : <UserPlus size={16} />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="px-1">
        <SectionTitle>Juegos populares</SectionTitle>
        <div className="flex flex-wrap gap-1.5">
          {data.topGames.map((g) => (
            <span key={g.game} className="text-xs px-2.5 py-1 rounded-full bg-[var(--color-surface-2)] text-[var(--color-muted)] border border-[var(--color-border)]">
              {g.game} <span className="text-[var(--color-comment)]">{compact(g.players)}</span>
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
