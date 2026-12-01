import { useCallback, useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { api } from "../lib/api.ts";
import { Avatar, gradientFor } from "./ui.tsx";
import { getSocket } from "../lib/socket.ts";
import { useRealtime } from "../chat/RealtimeContext.tsx";
import type { OpenChat } from "../lib/nav.ts";

interface Friend {
  id: string;
  nickname: string;
  avatar_url: string | null;
}
interface Group {
  id: string;
  name: string | null;
  role: string;
}

export function ChatList({
  activeId,
  onOpenChat,
  onManageGroups,
}: {
  activeId?: string;
  onOpenChat: (c: OpenChat) => void;
  onManageGroups: () => void;
}) {
  const { isOnline, unread } = useRealtime();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    const [f, g] = await Promise.all([
      api.get<Friend[]>("/friends"),
      api.get<Group[]>("/groups"),
    ]);
    setFriends(f);
    setGroups(g);
  }, []);

  useEffect(() => {
    void load();
    const socket = getSocket();
    const refresh = () => void load();
    socket.on("friend:accepted", refresh);
    socket.on("group:added", refresh);
    return () => {
      socket.off("friend:accepted", refresh);
      socket.off("group:added", refresh);
    };
  }, [load]);

  async function openDm(nickname: string) {
    const { conversationId } = await api.post<{ conversationId: string }>("/conversations/dm", { nickname });
    onOpenChat({ conversationId, title: nickname });
  }

  const rowBase = "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-[var(--color-surface-2)] transition-colors";
  const q = filter.trim().toLowerCase();
  const shownFriends = friends
    .filter((f) => !q || f.nickname.toLowerCase().includes(q))
    .sort((a, b) => Number(isOnline(b.id)) - Number(isOnline(a.id)) || a.nickname.localeCompare(b.nickname));
  const shownGroups = groups.filter((g) => !q || (g.name ?? "").toLowerCase().includes(q));

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-5 pb-3 border-b border-[var(--color-border)]">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-2xl font-bold">Chats</h2>
          <button onClick={onManageGroups} title="Grupos" aria-label="Gestionar grupos" className="w-9 h-9 rounded-xl flex items-center justify-center bg-[var(--color-surface-2)] hover:bg-[var(--color-accent)] hover:text-white transition">
            <Plus size={18} />
          </button>
        </div>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" />
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Buscar chats" aria-label="Buscar chats" className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-sm outline-none focus:border-[var(--color-purple)]" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {shownGroups.length > 0 && (
          <p className="px-3 pt-2 pb-1 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">Grupos</p>
        )}
        {shownGroups.map((g) => (
          <button
            key={g.id}
            onClick={() => onOpenChat({ conversationId: g.id, title: g.name ?? "Grupo" })}
            className={`${rowBase} ${activeId === g.id ? "bg-[var(--color-surface-2)] ring-1 ring-[var(--color-border-strong)]" : ""}`}
          >
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[#15161c] font-bold shrink-0" style={{ background: gradientFor(g.name ?? g.id) }}>
              {(g.name ?? "#").charAt(0)}
            </div>
            <span className="flex-1 truncate text-[var(--color-text)]">{g.name}</span>
            {unread[g.id] > 0 && (
              <span className="min-w-5 h-5 px-1 rounded-full bg-[var(--color-accent-strong)] text-white text-xs font-bold flex items-center justify-center">
                {unread[g.id]}
              </span>
            )}
            {g.role === "admin" && <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-[var(--color-surface-3)] text-[var(--color-muted)]">admin</span>}
          </button>
        ))}

        <p className="px-3 pt-4 pb-1 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">Amigos{friends.some((f) => isOnline(f.id)) ? ` · ${friends.filter((f) => isOnline(f.id)).length} en línea` : ""}</p>
        {shownFriends.length === 0 ? (
          <p className="px-3 py-2 text-sm text-[var(--color-muted)]">
            Agrega amigos desde la sección Amigos.
          </p>
        ) : (
          shownFriends.map((f) => (
            <button key={f.id} onClick={() => void openDm(f.nickname)} className={rowBase}>
              <Avatar url={f.avatar_url} name={f.nickname} online={isOnline(f.id)} />
              <span className="flex-1 truncate text-[var(--color-text)]">{f.nickname}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
