import { useEffect, useRef, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { Ban, Flag as FlagIcon, Heart, MessageCircle, MoreHorizontal, Share2, Trash2 } from "lucide-react";
import { api, mediaUrl } from "../lib/api.ts";
import { useAuth } from "../auth/AuthContext.tsx";
import { timeAgo } from "../lib/forum.ts";
import { MentionText } from "./MentionText.tsx";
import { Avatar, compact } from "./ui.tsx";
import { type Post, type PostComment } from "../lib/feed.ts";

export function PostCard({
  post,
  onDeleted,
  onAuthorBlocked,
  onOpenProfile,
}: {
  post: Post;
  onDeleted?: (id: string) => void;
  onAuthorBlocked?: (authorId: string) => void;
  onOpenProfile?: (nickname: string) => void;
}) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(post.liked);
  const [likeCount, setLikeCount] = useState(post.like_count);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<PostComment[] | null>(null);
  const [commentCount, setCommentCount] = useState(post.comment_count);
  const [text, setText] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const mine = post.author_id === user?.id;

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenuOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  async function toggleLike() {
    const prevLiked = liked;
    const prevCount = likeCount;
    setLiked(!prevLiked);
    setLikeCount(prevCount + (prevLiked ? -1 : 1));
    try {
      const r = await api.post<{ liked: boolean; like_count: number }>(`/posts/${post.id}/like`, {});
      setLiked(r.liked);
      setLikeCount(r.like_count);
    } catch {
      setLiked(prevLiked);
      setLikeCount(prevCount);
    }
  }

  async function openComments() {
    const next = !showComments;
    setShowComments(next);
    if (next && comments === null) {
      setComments(await api.get<PostComment[]>(`/posts/${post.id}/comments`).catch(() => []));
    }
  }

  async function sendComment(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    const created = await api.post<PostComment>(`/posts/${post.id}/comments`, { body });
    setComments((prev) => [...(prev ?? []), created]);
    setCommentCount((c) => c + 1);
    setText("");
  }

  async function remove() {
    setMenuOpen(false);
    if (!confirm("¿Borrar esta publicación?")) return;
    await api.del(`/posts/${post.id}`);
    onDeleted?.(post.id);
  }

  async function report() {
    setMenuOpen(false);
    const reason = prompt("¿Por qué reportas esta publicación?");
    if (reason === null) return;
    try {
      await api.post("/reports", { targetType: "post", targetId: post.id, reason });
      setToast("Gracias, recibimos tu reporte.");
    } catch {
      setToast("No se pudo enviar el reporte.");
    }
  }

  async function block() {
    setMenuOpen(false);
    if (!confirm(`¿Bloquear a ${post.author_nickname}? No verás su contenido ni podrá escribirte.`)) return;
    try {
      await api.post("/blocks", { nickname: post.author_nickname });
      onAuthorBlocked?.(post.author_id);
    } catch {
      setToast("No se pudo bloquear al usuario.");
    }
  }

  async function share() {
    await navigator.clipboard?.writeText(post.body).catch(() => undefined);
    setToast("Texto copiado al portapapeles.");
  }

  return (
    <article className="relative p-4 sm:p-5 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] transition">
      <header className="flex items-center gap-3 mb-3">
        <button onClick={() => onOpenProfile?.(post.author_nickname)} className="shrink-0">
          <Avatar url={post.author_avatar} name={post.author_nickname} />
        </button>
        <div className="flex-1 min-w-0">
          <button onClick={() => onOpenProfile?.(post.author_nickname)} className="font-semibold hover:underline">
            {post.author_nickname}
          </button>
          <p className="text-xs text-[var(--color-muted)]">{timeAgo(post.created_at)}</p>
        </div>
        <div className="relative" ref={menuRef}>
          <button onClick={() => setMenuOpen((o) => !o)} aria-label="Más opciones" className="p-1.5 rounded-lg text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)]">
            <MoreHorizontal size={18} />
          </button>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="absolute right-0 top-9 z-20 w-56 p-1 rounded-xl bg-[var(--color-surface-2)] border border-[var(--color-border-strong)] shadow-xl shadow-black/40 text-sm"
            >
              {mine ? (
                <button onClick={() => void remove()} className="flex w-full items-center gap-2 px-3 py-2 rounded-lg text-[var(--color-red)] hover:bg-[var(--color-surface-3)]">
                  <Trash2 size={16} /> Borrar publicación
                </button>
              ) : (
                <>
                  <button onClick={() => void report()} className="flex w-full items-center gap-2 px-3 py-2 rounded-lg hover:bg-[var(--color-surface-3)]">
                    <FlagIcon size={16} /> Reportar publicación
                  </button>
                  <button onClick={() => void block()} className="flex w-full items-center gap-2 px-3 py-2 rounded-lg text-[var(--color-red)] hover:bg-[var(--color-surface-3)]">
                    <Ban size={16} /> Bloquear a {post.author_nickname}
                  </button>
                </>
              )}
            </motion.div>
          )}
        </div>
      </header>

      {post.body && (
        <p className="text-[15px] leading-relaxed whitespace-pre-line mb-3">
          <MentionText text={post.body} />
        </p>
      )}
      {post.attachment_url && <img src={mediaUrl(post.attachment_url)} alt="" loading="lazy" className="rounded-xl max-h-[32rem] w-full object-cover mb-3 border border-[var(--color-border)]" />}

      <div className="flex items-center gap-1 -ml-2 text-sm text-[var(--color-muted)]">
        <button
          onClick={() => void toggleLike()}
          aria-pressed={liked}
          className={`group inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full transition ${liked ? "text-[var(--color-pink)]" : "hover:text-[var(--color-pink)] hover:bg-[rgb(255_121_198/0.1)]"}`}
        >
          <motion.span key={String(liked)} initial={{ scale: liked ? 0.6 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}>
            <Heart size={18} fill={liked ? "currentColor" : "none"} />
          </motion.span>
          <span className="tabular-nums">{compact(likeCount)}</span>
        </button>
        <button onClick={() => void openComments()} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:text-[var(--color-cyan)] hover:bg-[rgb(139_233_253/0.1)] transition">
          <MessageCircle size={18} />
          <span className="tabular-nums">{compact(commentCount)}</span>
        </button>
        <button onClick={() => void share()} aria-label="Compartir" className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:text-[var(--color-green)] hover:bg-[rgb(80_250_123/0.1)] transition">
          <Share2 size={17} />
        </button>
      </div>

      {showComments && (
        <div className="mt-3 pt-3 border-t border-[var(--color-border)]">
          {comments === null ? (
            <p className="text-xs text-[var(--color-muted)]">Cargando…</p>
          ) : (
            <div className="flex flex-col gap-3 mb-3">
              {comments.length === 0 && <p className="text-xs text-[var(--color-muted)]">Sé el primero en comentar.</p>}
              {comments.map((c) => (
                <div key={c.id} className="flex gap-2.5">
                  <button onClick={() => onOpenProfile?.(c.author_nickname)}>
                    <Avatar url={c.author_avatar} name={c.author_nickname} size="sm" />
                  </button>
                  <div className="min-w-0 px-3 py-2 rounded-2xl rounded-tl-sm bg-[var(--color-surface-2)]">
                    <p className="text-xs">
                      <span className="font-semibold">{c.author_nickname}</span> <span className="text-[var(--color-muted)]">· {timeAgo(c.created_at)}</span>
                    </p>
                    <p className="text-sm">
                      <MentionText text={c.body} />
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <form onSubmit={sendComment} className="flex gap-2">
            <input
              className="flex-1 px-4 py-2 rounded-full bg-[var(--color-bg)] border border-[var(--color-border)] text-sm outline-none focus:border-[var(--color-purple)]"
              placeholder="Escribe un comentario…"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button type="submit" disabled={!text.trim()} className="px-4 rounded-full text-sm font-semibold bg-[var(--color-accent-fill)] text-white disabled:opacity-40">
              Enviar
            </button>
          </form>
        </div>
      )}

      {toast && (
        <div role="status" className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg text-xs bg-[var(--color-surface-3)] border border-[var(--color-border-strong)]">
          {toast}
        </div>
      )}
    </article>
  );
}
