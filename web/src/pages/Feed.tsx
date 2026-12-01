import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ImagePlus, Send } from "lucide-react";
import { api } from "../lib/api.ts";
import { useAuth } from "../auth/AuthContext.tsx";
import { useMyAvatar } from "../lib/me.ts";
import { type Post, type PostsPage } from "../lib/feed.ts";
import { PostCard } from "../components/PostCard.tsx";
import { Stories } from "../components/Stories.tsx";
import { Alert, Avatar, Button, Skeleton } from "../components/ui.tsx";

type Scope = "discover" | "friends";

export function Feed({ onOpenProfile }: { onOpenProfile: (nickname: string) => void }) {
  const { user } = useAuth();
  const myAvatar = useMyAvatar(user?.nickname);
  const [scope, setScope] = useState<Scope>("discover");
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const loadingMore = useRef(false);
  const path = scope === "discover" ? "/feed/discover" : "/feed";

  const load = useCallback(async () => {
    setPosts(null);
    const page = await api.get<PostsPage>(`${path}?limit=20`);
    setPosts(page.posts);
    setCursor(page.nextCursor);
  }, [path]);

  useEffect(() => {
    void load().catch(() => setError("No se pudo cargar el feed."));
  }, [load]);

  const loadMore = useCallback(async () => {
    if (!cursor || loadingMore.current) return;
    loadingMore.current = true;
    try {
      const page = await api.get<PostsPage>(`${path}?limit=20&before=${encodeURIComponent(cursor)}`);
      setPosts((prev) => [...(prev ?? []), ...page.posts]);
      setCursor(page.nextCursor);
    } finally {
      loadingMore.current = false;
    }
  }, [cursor, path]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => entries[0]?.isIntersecting && void loadMore(), { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore]);

  async function publish(e: FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    setError("");
    try {
      const created = await api.post<Post>("/posts", { body: text });
      setPosts((prev) => [created, ...(prev ?? [])]);
      setBody("");
    } catch {
      setError("No se pudo publicar.");
    } finally {
      setBusy(false);
    }
  }

  async function publishImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      if (body.trim()) form.append("body", body.trim());
      const created = await api.upload<Post>("/posts/attachment", form);
      setPosts((prev) => [created, ...(prev ?? [])]);
      setBody("");
    } catch {
      setError("No se pudo subir la imagen (PNG/JPEG/WebP, máx 2 MB).");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Stories />

      <form onSubmit={publish} className="mb-5 p-4 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] focus-within:border-[var(--color-border-strong)] transition">
        <div className="flex gap-3">
          <Avatar name={user?.nickname ?? "?"} url={myAvatar} />
          <textarea
            className="flex-1 bg-transparent outline-none resize-none text-[15px] placeholder:text-[var(--color-muted)] min-h-12 pt-2"
            placeholder={`¿Qué estás jugando, ${user?.nickname ?? ""}?`}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={4000}
            rows={body.split("\n").length > 2 ? 4 : 2}
          />
        </div>
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-[var(--color-border)]">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-[var(--color-muted)] hover:text-[var(--color-green)] hover:bg-[var(--color-surface-2)] transition"
          >
            <ImagePlus size={18} /> Imagen
          </button>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={publishImage} />
          <div className="flex items-center gap-3">
            {body.length > 3500 && <span className="text-xs text-[var(--color-orange)]">{4000 - body.length}</span>}
            <Button type="submit" block={false} disabled={busy || !body.trim()} className="py-2">
              <Send size={16} /> Publicar
            </Button>
          </div>
        </div>
      </form>

      <div className="sticky top-0 z-10 -mx-1 px-1 py-2 mb-3 bg-[var(--color-bg)]/85 backdrop-blur">
        <div className="flex gap-6 border-b border-[var(--color-border)]">
          {(
            [
              ["discover", "Para ti"],
              ["friends", "Amigos"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setScope(id)}
              className={`relative pb-3 text-sm font-semibold transition ${scope === id ? "text-[var(--color-text)]" : "text-[var(--color-muted)] hover:text-[var(--color-text)]"}`}
            >
              {label}
              {scope === id && <motion.span layoutId="feed-tab" className="absolute left-0 right-0 -bottom-px h-0.5 rounded-full bg-[var(--color-accent)]" />}
            </button>
          ))}
        </div>
      </div>

      {error && <Alert kind="error">{error}</Alert>}

      {posts === null ? (
        <div className="flex flex-col gap-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-36" />)}</div>
      ) : posts.length === 0 ? (
        <div className="p-10 text-center rounded-2xl border border-dashed border-[var(--color-border-strong)] text-[var(--color-muted)]">
          {scope === "friends" ? "Tus amigos aún no publican. Agrega jugadores desde «Para ti»." : "Todavía no hay publicaciones."}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <AnimatePresence initial={false}>
            {posts.map((p) => (
              <motion.div key={p.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }}>
                <PostCard
                  post={p}
                  onOpenProfile={onOpenProfile}
                  onDeleted={(id) => setPosts((prev) => prev?.filter((x) => x.id !== id) ?? prev)}
                  onAuthorBlocked={(authorId) => setPosts((prev) => prev?.filter((x) => x.author_id !== authorId) ?? prev)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      <div ref={sentinel} className="h-10" />
      {cursor && posts && <Skeleton className="h-24" />}
    </div>
  );
}
