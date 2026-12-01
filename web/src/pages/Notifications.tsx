import { useEffect, useState } from "react";
import { api } from "../lib/api.ts";
import { Avatar } from "../components/ui.tsx";
import { timeAgo } from "../lib/forum.ts";
import {
  type Notification,
  type NotificationsPage,
  notificationAction,
  notificationIcon,
} from "../lib/notifications.ts";

export function Notifications() {
  const [items, setItems] = useState<Notification[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get<NotificationsPage>("/notifications?limit=30")
      .then((page) => {
        setItems(page.notifications);
        setCursor(page.nextCursor);
        setHasMore(page.nextCursor !== null);
      })
      .catch(() => setError("No se pudieron cargar los avisos."));
  }, []);

  async function loadMore() {
    if (!cursor) return;
    const page = await api.get<NotificationsPage>(`/notifications?limit=30&before=${encodeURIComponent(cursor)}`);
    setItems((prev) => [...prev, ...page.notifications]);
    setCursor(page.nextCursor);
    setHasMore(page.nextCursor !== null);
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-tight mb-6">Avisos</h1>
      {error && <p className="text-sm text-[var(--color-red)]">{error}</p>}

      {items.length === 0 ? (
        <p className="text-sm text-[var(--color-muted)]">No tienes avisos todavía.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((n) => (
            <div
              key={n.id}
              className={`relative flex items-center gap-3 p-3.5 rounded-2xl border transition ${
                n.read_at ? "bg-[var(--color-surface)] border-[var(--color-border)]" : "bg-[var(--color-surface-2)] border-[var(--color-border-strong)]"
              }`}
            >
              <div className="relative shrink-0">
                <Avatar url={n.actor_avatar} name={n.actor_nickname ?? "?"} />
                <span className="absolute -bottom-1 -right-1 text-sm">{notificationIcon(n.type)}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-[var(--color-text)]">
                  <span className="font-semibold">{n.actor_nickname ?? "Alguien"}</span>{" "}
                  {notificationAction(n.type)}
                </p>
                {n.preview && <p className="text-xs text-[var(--color-muted)] truncate">{n.preview}</p>}
              </div>
              <span className="text-xs text-[var(--color-muted)] shrink-0">{timeAgo(n.created_at)}</span>
            </div>
          ))}
        </div>
      )}

      {hasMore && (
        <button onClick={() => void loadMore()} className="mt-4 w-full text-sm text-[var(--color-purple)] hover:underline">
          Cargar más
        </button>
      )}
    </div>
  );
}
