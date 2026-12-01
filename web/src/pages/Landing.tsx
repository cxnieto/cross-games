import { useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { ArrowUp, Gamepad2, Globe2, MessageCircle, MessageSquare, MessagesSquare, ShieldCheck } from "lucide-react";
import { api } from "../lib/api.ts";
import { timeAgo, type Thread } from "../lib/forum.ts";
import type { Stats } from "../lib/explore.ts";
import { Logo } from "../components/Logo.tsx";
import { Avatar, compact } from "../components/ui.tsx";

const GAMES = ["Valorant", "League of Legends", "CS2", "Marvel Rivals", "THE FINALS", "Fortnite", "Minecraft", "Apex Legends", "Rocket League", "Dota 2", "Overwatch 2", "Elden Ring", "Helldivers 2", "Street Fighter 6"];

const FEATURES: Array<{ icon: ReactNode; title: string; text: string; color: string }> = [
  { icon: <MessageCircle size={20} />, title: "Chat en tiempo real", text: "DMs y grupos privados de hasta 20 con reacciones, imágenes y avisos de no leídos.", color: "var(--color-cyan)" },
  { icon: <Globe2 size={20} />, title: "Foros por idioma y país", text: "Comunidades por juego, región e idioma, con votos y comentarios anidados.", color: "var(--color-purple)" },
  { icon: <Gamepad2 size={20} />, title: "Jugando ahora", text: "Vincula Steam y muestra en tu perfil a qué estás jugando en este momento.", color: "var(--color-green)" },
  { icon: <ShieldCheck size={20} />, title: "Solo mayores de 18", text: "Email verificado, bloqueo y reportes para una comunidad sin tóxicos.", color: "var(--color-orange)" },
];

export function Landing({ children }: { children: ReactNode }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [threads, setThreads] = useState<Thread[]>([]);

  useEffect(() => {
    api.get<Stats>("/stats").then(setStats).catch(() => setStats(null));
    api.get<Thread[]>("/threads?sort=hot").then((t) => setThreads(t.slice(0, 5))).catch(() => setThreads([]));
  }, []);

  return (
    <div className="min-h-full overflow-y-auto bg-[var(--color-bg)]">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
        <div className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-[var(--color-accent)] opacity-[0.12] blur-3xl" />
        <div className="absolute top-20 -right-40 w-[520px] h-[520px] rounded-full bg-[var(--color-purple)] opacity-[0.12] blur-3xl" />

        <header className="relative max-w-7xl mx-auto flex items-center justify-between px-6 py-5">
          <div className="flex items-center gap-2.5">
            <Logo size={32} />
            <span className="font-display text-xl font-bold tracking-tight">
              CROSS<span className="text-[var(--color-accent)]">·</span>GAMES
            </span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-2 text-sm text-[var(--color-muted)]">
            <span className="w-2 h-2 rounded-full bg-[var(--color-green)] animate-pulse" />
            {stats ? `${compact(stats.users)} jugadores registrados` : "Comunidad gamer"}
          </span>
        </header>

        <main className="relative max-w-7xl mx-auto grid lg:grid-cols-[1.15fr_1fr] gap-12 px-6 pt-6 pb-16 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-accent-soft)] text-[var(--color-accent)] border border-[rgb(255_85_85/0.3)]">
              Red social para gamers · 18+
            </span>
            <h1 className="mt-5 font-display text-5xl sm:text-6xl xl:text-7xl font-bold leading-[0.95] tracking-tight">
              Tu <span className="text-gradient">squad</span>
              <br />
              te está esperando.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-[var(--color-muted)]">
              Encuentra gente con tu rango, tu idioma y tu horario. Chatea, arma grupos y discute el meta en foros de tu región.
            </p>
            <dl className="mt-10 grid grid-cols-3 max-w-lg gap-4">
              {[
                ["Jugadores", stats?.users],
                ["Hilos", stats?.threads],
                ["Comentarios", stats?.comments],
              ].map(([label, value]) => (
                <div key={label as string} className="p-4 rounded-2xl bg-[var(--color-surface)]/70 border border-[var(--color-border)] backdrop-blur">
                  <dt className="text-xs text-[var(--color-muted)]">{label}</dt>
                  <dd className="mt-1 font-display text-2xl font-bold">{value === undefined ? "—" : compact(value as number)}</dd>
                </div>
              ))}
            </dl>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
            {children}
          </motion.div>
        </main>
      </div>

      <div className="border-y border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden py-4" aria-hidden>
        <div className="flex w-max animate-marquee gap-10 font-display text-xl font-semibold text-[var(--color-muted)]">
          {[...GAMES, ...GAMES].map((g, i) => (
            <span key={i} className="flex items-center gap-10 whitespace-nowrap">
              {g}
              <span className="text-[var(--color-accent)]">✦</span>
            </span>
          ))}
        </div>
      </div>

      <section className="max-w-7xl mx-auto px-6 py-16 grid lg:grid-cols-[1fr_1.1fr] gap-12">
        <div>
          <h2 className="font-display text-3xl font-bold tracking-tight">Todo lo que tu comunidad necesita</h2>
          <p className="mt-2 text-[var(--color-muted)]">Hecho para jugar, no para hacer scroll infinito.</p>
          <div className="mt-8 grid sm:grid-cols-2 gap-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="p-5 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] transition">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ color: f.color, background: "var(--color-surface-2)" }}>
                  {f.icon}
                </div>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-[var(--color-muted)]">{f.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-4">
            <MessagesSquare size={20} className="text-[var(--color-accent)]" />
            <h2 className="font-display text-xl font-bold">Lo más votado ahora</h2>
          </div>
          <div className="rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] divide-y divide-[var(--color-border)]">
            {threads.length === 0
              ? Array.from({ length: 5 }, (_, i) => <div key={i} className="h-[76px] animate-pulse" />)
              : threads.map((t) => (
                  <div key={t.id} className="flex items-center gap-4 p-4">
                    <div className="flex flex-col items-center w-10 shrink-0 text-[var(--color-accent)]">
                      <ArrowUp size={16} />
                      <span className="text-sm font-bold text-[var(--color-text)]">{compact(t.score)}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{t.title}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
                        <Avatar name={t.author_nickname} url={t.author_avatar} size="xs" />
                        {t.author_nickname} · <span className="text-[var(--color-purple)]">{t.forum_name}</span> · {timeAgo(t.created_at)}
                      </p>
                    </div>
                    <span className="hidden sm:flex items-center gap-1 text-xs text-[var(--color-muted)]">
                      <MessageSquare size={14} /> {t.comment_count}
                    </span>
                  </div>
                ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--color-border)] py-8 text-center text-sm text-[var(--color-muted)]">
        Cross-Games © {new Date().getFullYear()} · Hecho en Panamá por Christian Nieto
      </footer>
    </div>
  );
}
