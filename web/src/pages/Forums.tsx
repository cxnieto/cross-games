import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Clock, Flame, MessageSquare, MessagesSquare, Plus, Search, Trophy, Users, X } from "lucide-react";
import { api, ApiError } from "../lib/api.ts";
import { type Forum, type Thread, type ThreadSort, type SearchResults, timeAgo } from "../lib/forum.ts";
import type { OpenChat } from "../lib/nav.ts";
import { Alert, Avatar, Button, Chip, Field, Flag, Skeleton, compact, gradientFor } from "../components/ui.tsx";
import { VoteBar } from "../components/VoteBar.tsx";
import { ThreadView } from "./ThreadView.tsx";
import { ChatView } from "./ChatView.tsx";

const CONTINENTS: Array<{ code: string; label: string }> = [
  { code: "", label: "Todo el mundo" },
  { code: "NA", label: "Norteamérica" },
  { code: "SA", label: "Sudamérica" },
  { code: "EU", label: "Europa" },
  { code: "AS", label: "Asia" },
  { code: "AF", label: "África" },
  { code: "OC", label: "Oceanía" },
];
const LANGUAGES = [
  { code: "", label: "Todos" },
  { code: "es", label: "Español" },
  { code: "en", label: "English" },
  { code: "pt", label: "Português" },
];
const SORTS: Array<{ id: ThreadSort; label: string; icon: ReactNode }> = [
  { id: "hot", label: "Popular", icon: <Flame size={15} /> },
  { id: "new", label: "Nuevo", icon: <Clock size={15} /> },
  { id: "top", label: "Top", icon: <Trophy size={15} /> },
];
const MESSAGES: Record<string, string> = {
  invalid_continent: "Continente inválido.",
  invalid_language_code: "Idioma inválido (2 letras).",
  invalid_country_code: "País inválido (2 letras).",
  invalid_request: "Revisa los datos.",
};

export function Forums({
  initialForum,
  onOpenChat,
  onOpenProfile,
}: {
  initialForum?: Forum | null;
  onOpenChat: (c: OpenChat) => void;
  onOpenProfile: (nickname: string) => void;
}) {
  const [forum, setForum] = useState<Forum | null>(initialForum ?? null);
  const [threadId, setThreadId] = useState<string | null>(null);

  useEffect(() => {
    if (initialForum) {
      setForum(initialForum);
      setThreadId(null);
    }
  }, [initialForum]);

  if (threadId) return <ThreadView threadId={threadId} onBack={() => setThreadId(null)} onOpenProfile={onOpenProfile} />;
  if (forum) return <ForumPage forum={forum} onBack={() => setForum(null)} onOpenThread={setThreadId} onOpenProfile={onOpenProfile} />;
  return <ForumsHome onOpenForum={setForum} onOpenThread={setThreadId} onOpenChat={onOpenChat} onOpenProfile={onOpenProfile} />;
}

function ForumsHome({
  onOpenForum,
  onOpenThread,
  onOpenChat,
  onOpenProfile,
}: {
  onOpenForum: (f: Forum) => void;
  onOpenThread: (id: string) => void;
  onOpenChat: (c: OpenChat) => void;
  onOpenProfile: (nickname: string) => void;
}) {
  const [tab, setTab] = useState<"threads" | "communities">("threads");
  const [forums, setForums] = useState<Forum[] | null>(null);
  const [language, setLanguage] = useState("");
  const [continent, setContinent] = useState("");
  const [country, setCountry] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    const qs = new URLSearchParams();
    if (country) qs.set("country", country);
    if (language) qs.set("language", language);
    if (continent) qs.set("continent", continent);
    setForums(await api.get<Forum[]>(`/forums?${qs.toString()}`));
  }, [country, language, continent]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults(null);
      return;
    }
    const t = setTimeout(() => {
      api.get<SearchResults>(`/search?q=${encodeURIComponent(q)}`).then(setResults).catch(() => setResults(null));
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  async function openDm(nickname: string) {
    const { conversationId } = await api.post<{ conversationId: string }>("/conversations/dm", { nickname });
    onOpenChat({ conversationId, title: nickname });
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Foros</h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">Comunidades por juego, idioma y región.</p>
        </div>
        <Button block={false} onClick={() => setCreating(true)}>
          <Plus size={18} /> Crear foro
        </Button>
      </div>

      <div className="relative mb-5">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" />
        <input
          className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] outline-none focus:border-[var(--color-purple)] transition"
          placeholder="Buscar foros y jugadores…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Buscar"
        />
      </div>

      {results ? (
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-2">Foros</h2>
            {results.forums.length === 0 && <p className="text-sm text-[var(--color-muted)]">Sin resultados.</p>}
            {results.forums.map((f) => (
              <button key={f.id} onClick={() => onOpenForum(f)} className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--color-surface-2)] text-left">
                <span className="w-8 h-8 rounded-lg" style={{ background: gradientFor(f.name) }} />
                <span className="flex-1 truncate">{f.name}</span>
                <Flag code={f.country_code} />
              </button>
            ))}
          </div>
          <div className="p-4 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-2">Jugadores</h2>
            {results.users.length === 0 && <p className="text-sm text-[var(--color-muted)]">Sin resultados.</p>}
            {results.users.map((u) => (
              <div key={u.id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--color-surface-2)]">
                <button onClick={() => onOpenProfile(u.nickname)} className="flex flex-1 items-center gap-3 min-w-0 text-left">
                  <Avatar name={u.nickname} url={u.avatar_url} size="sm" />
                  <span className="truncate">{u.nickname}</span>
                </button>
                <button onClick={() => void openDm(u.nickname)} className="text-xs font-semibold text-[var(--color-purple)] hover:underline">
                  Mensaje
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="flex gap-1 p-1 mb-5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] w-fit">
            {(
              [
                ["threads", "Hilos populares"],
                ["communities", "Comunidades"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition ${tab === id ? "bg-[var(--color-surface-3)] text-[var(--color-text)]" : "text-[var(--color-muted)] hover:text-[var(--color-text)]"}`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "threads" ? (
            <>
              <div className="flex gap-3 overflow-x-auto pb-3 mb-4 -mx-1 px-1">
                {(forums ?? []).slice(0, 8).map((f) => (
                  <button key={f.id} onClick={() => onOpenForum(f)} className="shrink-0 w-44 text-left rounded-2xl overflow-hidden bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] hover:-translate-y-0.5 transition">
                    <div className="h-14" style={{ background: gradientFor(f.name) }} />
                    <div className="p-3">
                      <p className="text-sm font-semibold truncate">{f.name}</p>
                      <p className="text-xs text-[var(--color-muted)]">{compact(f.thread_count ?? 0)} hilos</p>
                    </div>
                  </button>
                ))}
              </div>
              <ThreadList url="/threads" showForum onOpenThread={onOpenThread} onOpenProfile={onOpenProfile} />
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 mb-5">
                {LANGUAGES.map((l) => (
                  <Chip key={l.code} active={language === l.code} onClick={() => setLanguage(l.code)}>
                    {l.label}
                  </Chip>
                ))}
                <select
                  value={continent}
                  onChange={(e) => setContinent(e.target.value)}
                  aria-label="Continente"
                  className="px-3 py-1 rounded-full text-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] outline-none"
                >
                  {CONTINENTS.map((c) => (
                    <option key={c.code} value={c.code}>{c.label}</option>
                  ))}
                </select>
                <input
                  value={country}
                  onChange={(e) => setCountry(e.target.value.toUpperCase().slice(0, 2))}
                  placeholder="País (PA)"
                  aria-label="Código de país"
                  className="w-24 px-3 py-1 rounded-full text-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] outline-none"
                />
              </div>
              {forums === null ? (
                <div className="grid sm:grid-cols-2 gap-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-40" />)}</div>
              ) : forums.length === 0 ? (
                <p className="text-sm text-[var(--color-muted)]">No hay foros con esos filtros.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {forums.map((f, i) => (
                    <motion.button
                      key={f.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i, 10) * 0.03 }}
                      onClick={() => onOpenForum(f)}
                      className="group text-left rounded-2xl overflow-hidden bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] transition"
                    >
                      <div className="relative h-20" style={{ background: gradientFor(f.name) }}>
                        <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-surface)] to-transparent opacity-70" />
                        {f.game && <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-black/40 text-white backdrop-blur">{f.game}</span>}
                      </div>
                      <div className="p-4 -mt-6 relative">
                        <p className="font-semibold flex items-center gap-2 group-hover:text-[var(--color-accent)] transition">
                          {f.name} <Flag code={f.country_code} />
                        </p>
                        <p className="mt-1 text-sm text-[var(--color-muted)] line-clamp-2 min-h-10">{f.description || "Sin descripción."}</p>
                        <p className="mt-3 flex items-center gap-4 text-xs text-[var(--color-muted)]">
                          <span className="inline-flex items-center gap-1"><MessagesSquare size={14} /> {compact(f.thread_count ?? 0)} hilos</span>
                          <span className="inline-flex items-center gap-1"><Users size={14} /> {compact(f.member_count ?? 0)} miembros</span>
                          <span className="uppercase">{f.language_code}</span>
                        </p>
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}

      <AnimatePresence>{creating && <CreateForumModal onClose={() => setCreating(false)} onCreated={(f) => { setCreating(false); onOpenForum(f); void load(); }} />}</AnimatePresence>
    </div>
  );
}

function ThreadList({
  url,
  showForum = false,
  onOpenThread,
  onOpenProfile,
  reloadKey = 0,
}: {
  url: string;
  showForum?: boolean;
  onOpenThread: (id: string) => void;
  onOpenProfile: (nickname: string) => void;
  reloadKey?: number;
}) {
  const [sort, setSort] = useState<ThreadSort>("hot");
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    setThreads(null);
    api
      .get<Thread[]>(`${url}?sort=${sort}`)
      .then((t) => {
        setThreads(t);
        setHasMore(t.length === 30);
      })
      .catch(() => setThreads([]));
  }, [url, sort, reloadKey]);

  async function more() {
    const next = await api.get<Thread[]>(`${url}?sort=${sort}&offset=${threads?.length ?? 0}`);
    setThreads((prev) => [...(prev ?? []), ...next]);
    setHasMore(next.length === 30);
  }

  async function vote(t: Thread, next: number) {
    const patch = (score: number, my: number) => setThreads((prev) => prev?.map((x) => (x.id === t.id ? { ...x, score, my_vote: my } : x)) ?? prev);
    patch(t.score - t.my_vote + next, next);
    try {
      const { score } = await api.post<{ score: number }>(`/threads/${t.id}/vote`, { value: next });
      patch(score, next);
    } catch {
      patch(t.score, t.my_vote);
    }
  }

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {SORTS.map((s) => (
          <Chip key={s.id} active={sort === s.id} onClick={() => setSort(s.id)}>
            {s.icon} {s.label}
          </Chip>
        ))}
      </div>
      {threads === null ? (
        <div className="flex flex-col gap-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : threads.length === 0 ? (
        <div className="p-10 text-center rounded-2xl border border-dashed border-[var(--color-border-strong)] text-[var(--color-muted)]">
          Aún no hay hilos. ¡Crea el primero!
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {threads.map((t) => (
            <article
              key={t.id}
              onClick={() => onOpenThread(t.id)}
              className="flex gap-3 p-4 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] cursor-pointer transition"
            >
              <VoteBar score={t.score} value={t.my_vote} onVote={(n) => void vote(t, n)} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-[var(--color-muted)]">
                  {showForum && t.forum_name && <span className="font-semibold text-[var(--color-purple)]">{t.forum_name}</span>}
                  {showForum && <span>·</span>}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenProfile(t.author_nickname);
                    }}
                    className="inline-flex items-center gap-1.5 hover:underline"
                  >
                    <Avatar name={t.author_nickname} url={t.author_avatar} size="xs" /> {t.author_nickname}
                  </button>
                  <span>· {timeAgo(t.created_at)}</span>
                </p>
                <h3 className="mt-1.5 font-semibold leading-snug">{t.title}</h3>
                {t.body && <p className="mt-1 text-sm text-[var(--color-muted)] line-clamp-2">{t.body}</p>}
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-muted)]">
                  <MessageSquare size={14} /> {t.comment_count} comentarios
                </p>
              </div>
            </article>
          ))}
          {hasMore && (
            <Button variant="soft" onClick={() => void more()}>
              Cargar más
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function ForumPage({
  forum,
  onBack,
  onOpenThread,
  onOpenProfile,
}: {
  forum: Forum;
  onBack: () => void;
  onOpenThread: (id: string) => void;
  onOpenProfile: (nickname: string) => void;
}) {
  const [full, setFull] = useState<Forum>(forum);
  const [composer, setComposer] = useState(false);
  const [chat, setChat] = useState(false);
  const [draft, setDraft] = useState({ title: "", body: "" });
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    api.get<Forum>(`/forums/${forum.id}`).then(setFull).catch(() => undefined);
  }, [forum.id]);

  async function create(e: FormEvent) {
    e.preventDefault();
    const title = draft.title.trim();
    if (!title) return;
    setError("");
    try {
      const created = await api.post<Thread>(`/forums/${forum.id}/threads`, { title, body: draft.body.trim() });
      setDraft({ title: "", body: "" });
      setComposer(false);
      setReloadKey((k) => k + 1);
      onOpenThread(created.id);
    } catch {
      setError("No se pudo publicar.");
    }
  }

  return (
    <div>
      <button onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]">
        <ArrowLeft size={16} /> Todos los foros
      </button>

      <div className="rounded-2xl overflow-hidden bg-[var(--color-surface)] border border-[var(--color-border)] mb-5">
        <div className="relative h-32" style={{ background: gradientFor(full.name, 120) }}>
          <div className="absolute inset-0 bg-grid opacity-60" />
        </div>
        <div className="relative px-5 pb-5">
          <span className="block -mt-8 w-16 h-16 rounded-2xl ring-4 ring-[var(--color-surface)] flex items-center justify-center font-display text-2xl font-bold text-[#15161c]" style={{ background: gradientFor(full.name + "icon") }}>
            {full.name.charAt(0)}
          </span>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold flex items-center gap-2">
                {full.name} <Flag code={full.country_code} />
              </h1>
              <p className="text-xs text-[var(--color-muted)] uppercase tracking-wide">
                {full.language_code} · {full.continent}
                {full.game ? ` · ${full.game}` : ""}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="soft" block={false} onClick={() => setChat((c) => !c)}>
                <MessagesSquare size={16} /> {chat ? "Ver hilos" : "Chat en vivo"}
              </Button>
              <Button block={false} onClick={() => setComposer((c) => !c)}>
                <Plus size={16} /> Nuevo hilo
              </Button>
            </div>
          </div>
          {full.description && <p className="mt-4 text-sm text-[var(--color-muted)]">{full.description}</p>}
          <div className="mt-4 flex gap-6 text-sm">
            <span><strong className="font-display text-lg">{compact(full.thread_count ?? 0)}</strong> <span className="text-[var(--color-muted)]">hilos</span></span>
            <span><strong className="font-display text-lg">{compact(full.member_count ?? 0)}</strong> <span className="text-[var(--color-muted)]">miembros</span></span>
          </div>
        </div>
      </div>

      {error && <Alert kind="error">{error}</Alert>}

      <AnimatePresence>
        {composer && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={create}
            className="overflow-hidden mb-5"
          >
            <div className="p-4 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
              <input
                className="w-full mb-3 px-3.5 py-2.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] font-semibold outline-none focus:border-[var(--color-purple)]"
                placeholder="Título del hilo"
                value={draft.title}
                maxLength={200}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                autoFocus
              />
              <textarea
                className="w-full mb-3 px-3.5 py-2.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] outline-none focus:border-[var(--color-purple)] resize-y min-h-24"
                placeholder="Cuéntanos más (opcional)"
                value={draft.body}
                onChange={(e) => setDraft({ ...draft, body: e.target.value })}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" block={false} onClick={() => setComposer(false)}>Cancelar</Button>
                <Button type="submit" block={false} disabled={!draft.title.trim()}>Publicar hilo</Button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {chat ? (
        <div className="h-[70vh] rounded-2xl overflow-hidden border border-[var(--color-border)]">
          <ChatView conversationId={full.conversation_id} title={full.name} isForum forumId={full.id} />
        </div>
      ) : (
        <ThreadList url={`/forums/${forum.id}/threads`} onOpenThread={onOpenThread} onOpenProfile={onOpenProfile} reloadKey={reloadKey} />
      )}
    </div>
  );
}

function CreateForumModal({ onClose, onCreated }: { onClose: () => void; onCreated: (f: Forum) => void }) {
  const [form, setForm] = useState({ name: "", description: "", game: "", languageCode: "es", continent: "NA", countryCode: "" });
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const f = await api.post<Forum>("/forums", {
        name: form.name,
        description: form.description,
        game: form.game || null,
        languageCode: form.languageCode,
        continent: form.continent,
        countryCode: form.countryCode || null,
      });
      onCreated(f);
    } catch (err) {
      setError(err instanceof ApiError ? (MESSAGES[err.code] ?? "Revisa los datos.") : "Error inesperado.");
    }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <motion.form
        initial={{ scale: 0.96, y: 10 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 10 }}
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-2xl"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-xl font-bold">Crear foro</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="p-1 rounded-lg text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)]">
            <X size={18} />
          </button>
        </div>
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Nombre" value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <Field label="Descripción" value={form.description} maxLength={300} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <Field label="Juego (opcional)" value={form.game} maxLength={60} onChange={(e) => setForm({ ...form, game: e.target.value })} />
        <div className="grid grid-cols-3 gap-3">
          <label className="block mb-4">
            <span className="block mb-1.5 text-sm font-medium text-[var(--color-muted)]">Idioma</span>
            <select value={form.languageCode} onChange={(e) => setForm({ ...form, languageCode: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] outline-none">
              {LANGUAGES.filter((l) => l.code).map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
          </label>
          <label className="block mb-4">
            <span className="block mb-1.5 text-sm font-medium text-[var(--color-muted)]">Continente</span>
            <select value={form.continent} onChange={(e) => setForm({ ...form, continent: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] outline-none">
              {CONTINENTS.filter((c) => c.code).map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
            </select>
          </label>
          <Field label="País" placeholder="PA" value={form.countryCode} maxLength={2} onChange={(e) => setForm({ ...form, countryCode: e.target.value.toUpperCase() })} />
        </div>
        <Button type="submit">Crear foro</Button>
      </motion.form>
    </motion.div>
  );
}
