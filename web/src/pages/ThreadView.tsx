import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, MessageSquare, Reply } from "lucide-react";
import { api, mediaUrl } from "../lib/api.ts";
import { useAuth } from "../auth/AuthContext.tsx";
import { VoteBar } from "../components/VoteBar.tsx";
import { MentionText } from "../components/MentionText.tsx";
import { Alert, Avatar, Button, Skeleton } from "../components/ui.tsx";
import { type Thread, type Comment, type CommentNode, buildCommentTree, timeAgo } from "../lib/forum.ts";

export function ThreadView({
  threadId,
  onBack,
  onOpenProfile,
}: {
  threadId: string;
  onBack: () => void;
  onOpenProfile?: (nickname: string) => void;
}) {
  const { user } = useAuth();
  const [thread, setThread] = useState<Thread | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [t, c] = await Promise.all([api.get<Thread>(`/threads/${threadId}`), api.get<Comment[]>(`/threads/${threadId}/comments`)]);
    setThread(t);
    setComments(c);
  }, [threadId]);

  useEffect(() => {
    void load().catch(() => setError("No se pudo cargar el hilo."));
  }, [load]);

  async function voteThread(next: number) {
    if (!thread) return;
    const prev = thread;
    setThread({ ...thread, my_vote: next, score: thread.score - thread.my_vote + next });
    try {
      const { score } = await api.post<{ score: number }>(`/threads/${threadId}/vote`, { value: next });
      setThread((t) => (t ? { ...t, score, my_vote: next } : t));
    } catch {
      setThread(prev);
    }
  }

  async function voteComment(commentId: string, next: number) {
    setComments((prev) => prev.map((c) => (c.id === commentId ? { ...c, my_vote: next, score: c.score - c.my_vote + next } : c)));
    try {
      const { score } = await api.post<{ score: number }>(`/comments/${commentId}/vote`, { value: next });
      setComments((prev) => prev.map((c) => (c.id === commentId ? { ...c, score, my_vote: next } : c)));
    } catch {
      void load();
    }
  }

  async function submitComment(body: string, parentId: string | null): Promise<void> {
    const created = await api.post<Comment>(`/threads/${threadId}/comments`, { body, parentId });
    setComments((prev) => [...prev, created]);
    setThread((t) => (t ? { ...t, comment_count: t.comment_count + 1 } : t));
  }

  async function sendReply(e: FormEvent) {
    e.preventDefault();
    const body = reply.trim();
    if (!body) return;
    setError("");
    try {
      await submitComment(body, null);
      setReply("");
    } catch {
      setError("No se pudo comentar.");
    }
  }

  const tree = buildCommentTree(comments);

  return (
    <div>
      <button onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]">
        <ArrowLeft size={16} /> Volver
      </button>
      {error && <Alert kind="error">{error}</Alert>}

      {!thread ? (
        <Skeleton className="h-48" />
      ) : (
        <article className="flex gap-4 p-5 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
          <VoteBar score={thread.score} value={thread.my_vote} onVote={voteThread} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
              {thread.forum_name && <span className="font-semibold text-[var(--color-purple)]">{thread.forum_name}</span>}
              <button onClick={() => onOpenProfile?.(thread.author_nickname)} className="inline-flex items-center gap-1.5 hover:underline">
                <Avatar name={thread.author_nickname} url={thread.author_avatar} size="xs" /> {thread.author_nickname}
              </button>
              · {timeAgo(thread.created_at)}
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold leading-tight">{thread.title}</h1>
            {thread.attachment_url && <img src={mediaUrl(thread.attachment_url)} alt="" className="mt-3 rounded-xl max-h-[28rem] object-contain" />}
            {thread.body && (
              <p className="mt-3 text-[var(--color-text)]/90 leading-relaxed whitespace-pre-line">
                <MentionText text={thread.body} />
              </p>
            )}
            <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-[var(--color-muted)]">
              <MessageSquare size={16} /> {thread.comment_count} comentarios
            </p>
          </div>
        </article>
      )}

      <form onSubmit={sendReply} className="mt-4 p-3 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] flex gap-3 items-start">
        <Avatar name={user?.nickname ?? "?"} size="sm" />
        <textarea
          className="flex-1 min-h-11 px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] outline-none focus:border-[var(--color-purple)] resize-y text-sm"
          placeholder="Comparte lo que piensas…"
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          rows={1}
        />
        <Button type="submit" block={false} disabled={!reply.trim()}>Comentar</Button>
      </form>

      <div className="mt-6 flex flex-col gap-4">
        {tree.length === 0 && thread && <p className="text-sm text-[var(--color-muted)]">Sé el primero en comentar.</p>}
        {tree.map((node) => (
          <CommentItem key={node.id} node={node} depth={0} meId={user?.id ?? null} onVote={voteComment} onReply={submitComment} onOpenProfile={onOpenProfile} />
        ))}
      </div>
    </div>
  );
}

function CommentItem({
  node,
  depth,
  meId,
  onVote,
  onReply,
  onOpenProfile,
}: {
  node: CommentNode;
  depth: number;
  meId: string | null;
  onVote: (commentId: string, next: number) => void;
  onReply: (body: string, parentId: string) => Promise<void>;
  onOpenProfile?: (nickname: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  async function send(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    await onReply(body, node.id);
    setText("");
    setOpen(false);
  }

  return (
    <div className={depth > 0 ? "pl-4 ml-3 border-l-2 border-[var(--color-border)] hover:border-[var(--color-border-strong)] transition" : ""}>
      <div className="flex items-start gap-3">
        <button onClick={() => onOpenProfile?.(node.author_nickname)} className="shrink-0 mt-0.5">
          <Avatar name={node.author_nickname} size="sm" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-[var(--color-muted)]">
            <span className={`font-semibold ${node.author_id === meId ? "text-[var(--color-accent)]" : "text-[var(--color-text)]"}`}>{node.author_nickname}</span> · {timeAgo(node.created_at)}
          </p>
          <p className="mt-0.5 text-sm leading-relaxed">
            <MentionText text={node.body} />
          </p>
          <div className="mt-1 flex items-center gap-3">
            <VoteBar horizontal score={node.score} value={node.my_vote} onVote={(n) => onVote(node.id, n)} />
            <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-text)]">
              <Reply size={14} /> Responder
            </button>
          </div>
          {open && (
            <form onSubmit={send} className="mt-2 flex gap-2">
              <input
                autoFocus
                className="flex-1 px-3 py-1.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-sm outline-none focus:border-[var(--color-purple)]"
                placeholder={`Responder a ${node.author_nickname}…`}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <Button type="submit" block={false} className="py-1.5 text-sm">Enviar</Button>
            </form>
          )}
          {node.children.length > 0 && (
            <div className="mt-3 flex flex-col gap-3">
              {node.children.map((child) => (
                <CommentItem key={child.id} node={child} depth={depth + 1} meId={meId} onVote={onVote} onReply={onReply} onOpenProfile={onOpenProfile} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
