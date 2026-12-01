import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, MessageCircle, UserPlus, X } from "lucide-react";
import { api, ApiError } from "../lib/api.ts";
import { getSocket } from "../lib/socket.ts";
import { Button, Alert, Avatar as UiAvatar } from "../components/ui.tsx";

interface Friend {
  id: string;
  nickname: string;
  avatar_url: string | null;
}
interface Request {
  friendship_id: string;
  id: string;
  nickname: string;
  avatar_url: string | null;
}

const MESSAGES: Record<string, string> = {
  user_not_found: "No existe ese nickname.",
  cannot_add_self: "No puedes agregarte a ti mismo.",
  already_friends: "Ya son amigos.",
  already_requested: "Ya enviaste una solicitud.",
  invalid_request: "Nickname inválido.",
};

function Avatar({ url, nickname }: { url: string | null; nickname: string }) {
  return <UiAvatar url={url} name={nickname} />;
}

interface OpenChat {
  conversationId: string;
  title: string;
}

export function Friends({ onOpenChat }: { onOpenChat: (chat: OpenChat) => void }) {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const load = useCallback(async () => {
    const [f, r] = await Promise.all([
      api.get<Friend[]>("/friends"),
      api.get<Request[]>("/friends/requests"),
    ]);
    setFriends(f);
    setRequests(r);
  }, []);

  useEffect(() => {
    void load();
    const socket = getSocket();
    const refresh = () => void load();
    socket.on("friend:request", refresh);
    socket.on("friend:accepted", refresh);
    return () => {
      socket.off("friend:request", refresh);
      socket.off("friend:accepted", refresh);
    };
  }, [load]);

  async function add(e: FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    try {
      const res = await api.post<{ status: string }>("/friends/request", { nickname });
      setInfo(res.status === "accepted" ? "¡Ya son amigos!" : "Solicitud enviada.");
      setNickname("");
      await load();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "error";
      setError(MESSAGES[code] ?? "Error inesperado.");
    }
  }

  async function accept(id: string) {
    await api.post(`/friends/${id}/accept`, {});
    await load();
  }
  async function reject(id: string) {
    await api.post(`/friends/${id}/reject`, {});
    await load();
  }

  async function chat(nickname: string) {
    const { conversationId } = await api.post<{ conversationId: string }>("/conversations/dm", { nickname });
    onOpenChat({ conversationId, title: nickname });
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-tight mb-6">Amigos</h1>
      {error && <Alert kind="error">{error}</Alert>}
      {info && <Alert kind="success">{info}</Alert>}

      <form onSubmit={add} className="mb-8 p-4 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
        <label className="block mb-2 text-sm font-medium text-[var(--color-muted)]" htmlFor="add-friend">Agregar por nickname</label>
        <div className="flex gap-2">
          <input
            id="add-friend"
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] outline-none focus:border-[var(--color-purple)]"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="otro_jugador"
            required
          />
          <Button type="submit" block={false}><UserPlus size={18} /> Enviar</Button>
        </div>
      </form>

      {requests.length > 0 && (
        <div className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-3">Solicitudes recibidas · {requests.length}</h2>
          <div className="grid sm:grid-cols-2 gap-3">
          {requests.map((r) => (
            <div key={r.friendship_id} className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
              <Avatar url={r.avatar_url} nickname={r.nickname} />
              <span className="flex-1 min-w-0 truncate font-medium">{r.nickname}</span>
              <button onClick={() => void accept(r.friendship_id)} aria-label={`Aceptar a ${r.nickname}`} className="w-9 h-9 rounded-full flex items-center justify-center bg-[rgb(80_250_123/0.15)] text-[var(--color-green)] hover:bg-[var(--color-green)] hover:text-[#15161c] transition"><Check size={18} /></button>
              <button onClick={() => void reject(r.friendship_id)} aria-label={`Rechazar a ${r.nickname}`} className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--color-surface-2)] text-[var(--color-muted)] hover:bg-[var(--color-red)] hover:text-white transition"><X size={18} /></button>
            </div>
          ))}
          </div>
        </div>
      )}

      <div className="mb-6">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-3">Mis amigos · {friends.length}</h2>
        {friends.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">Aún no tienes amigos agregados.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
          {friends.map((f) => (
            <div key={f.id} className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] transition">
              <Avatar url={f.avatar_url} nickname={f.nickname} />
              <span className="flex-1 min-w-0 truncate font-medium">{f.nickname}</span>
              <button onClick={() => void chat(f.nickname)} aria-label={`Chatear con ${f.nickname}`} className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--color-surface-2)] text-[var(--color-muted)] hover:bg-[var(--color-purple)] hover:text-[#15161c] transition">
                <MessageCircle size={18} />
              </button>
            </div>
          ))}
          </div>
        )}
      </div>

    </div>
  );
}
