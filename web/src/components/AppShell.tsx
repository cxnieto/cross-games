import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Home, LogOut, MessageCircle, MessagesSquare, User, Users, X } from "lucide-react";
import { useAuth } from "../auth/AuthContext.tsx";
import { useRealtime } from "../chat/RealtimeContext.tsx";
import { api } from "../lib/api.ts";
import type { OpenChat } from "../lib/nav.ts";
import type { Forum } from "../lib/forum.ts";
import { ChatList } from "./ChatList.tsx";
import { ChatView } from "../pages/ChatView.tsx";
import { Friends } from "../pages/Friends.tsx";
import { Groups } from "../pages/Groups.tsx";
import { Forums } from "../pages/Forums.tsx";
import { Feed } from "../pages/Feed.tsx";
import { Notifications } from "../pages/Notifications.tsx";
import { Profile } from "../pages/Profile.tsx";
import { EditProfile } from "../pages/EditProfile.tsx";
import { ExplorePanel } from "./ExplorePanel.tsx";
import { Logo } from "./Logo.tsx";
import { Avatar } from "./ui.tsx";
import { useMyAvatar } from "../lib/me.ts";

type Section = "feed" | "forums" | "chats" | "friends" | "notifs" | "profile";

const NAV: Array<{ id: Section; label: string; icon: typeof Home }> = [
  { id: "feed", label: "Inicio", icon: Home },
  { id: "forums", label: "Foros", icon: MessagesSquare },
  { id: "chats", label: "Chats", icon: MessageCircle },
  { id: "friends", label: "Amigos", icon: Users },
  { id: "notifs", label: "Avisos", icon: Bell },
  { id: "profile", label: "Perfil", icon: User },
];

const SECTIONS = NAV.map((n) => n.id);
const readHash = (): Section => {
  const h = window.location.hash.replace(/^#\/?/, "") as Section;
  return SECTIONS.includes(h) ? h : "feed";
};

function Badge({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--color-accent-fill)] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[var(--color-surface)]">
      {n > 99 ? "99+" : n}
    </span>
  );
}

export function AppShell() {
  const { user, logout } = useAuth();
  const { unread, notifUnread, markRead, markNotifsRead, setActiveConversation } = useRealtime();
  const [section, setSectionState] = useState<Section>(readHash);
  const [chat, setChat] = useState<OpenChat | null>(null);
  const [chatsPanel, setChatsPanel] = useState<"chat" | "groups">("chat");
  const [profileMode, setProfileMode] = useState<"view" | "edit">("view");
  const [viewing, setViewing] = useState<string | null>(null);
  const [forumTarget, setForumTarget] = useState<Forum | null>(null);
  const [steamMsg, setSteamMsg] = useState<string | null>(null);

  const myAvatar = useMyAvatar(user?.nickname);
  const totalUnread = Object.values(unread).reduce((a, b) => a + b, 0);

  const setSection = useCallback((s: Section) => {
    setSectionState(s);
    setViewing(null);
    setProfileMode("view");
    if (window.location.hash !== `#/${s}`) window.history.pushState(null, "", `#/${s}`);
  }, []);

  useEffect(() => {
    const onPop = () => {
      setSectionState(readHash());
      setViewing(null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (chat && !chat.isForum && section === "chats") {
      setActiveConversation(chat.conversationId);
      void markRead(chat.conversationId);
    } else {
      setActiveConversation(null);
    }
  }, [chat, section, markRead, setActiveConversation]);

  useEffect(() => {
    if (section === "notifs") markNotifsRead();
  }, [section, markNotifsRead]);

  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get("steam");
    if (!result) return;
    const messages: Record<string, string> = {
      linked: "Cuenta de Steam vinculada.",
      error: "No se pudo vincular Steam. Intenta de nuevo.",
      login_required: "Inicia sesión antes de vincular Steam.",
    };
    setSteamMsg(messages[result] ?? null);
    window.history.replaceState({}, "", window.location.pathname + window.location.hash);
  }, []);

  function openChat(c: OpenChat) {
    setChat(c);
    setChatsPanel("chat");
    setSection("chats");
  }

  async function messageUser(nickname: string) {
    const { conversationId } = await api.post<{ conversationId: string }>("/conversations/dm", { nickname });
    openChat({ conversationId, title: nickname });
  }

  const openProfile = (nickname: string) => {
    if (nickname === user?.nickname) {
      setSection("profile");
      return;
    }
    setViewing(nickname);
    document.getElementById("page-scroll")?.scrollTo({ top: 0 });
  };

  const openForum = (f: Forum) => {
    setForumTarget({ ...f });
    setSection("forums");
  };

  function renderPage(): ReactNode {
    if (viewing) return <Profile nickname={viewing} onBack={() => setViewing(null)} onMessage={(n) => void messageUser(n)} onOpenProfile={openProfile} />;
    switch (section) {
      case "feed":
        return <Feed onOpenProfile={openProfile} />;
      case "forums":
        return <Forums initialForum={forumTarget} onOpenChat={openChat} onOpenProfile={openProfile} />;
      case "friends":
        return <Friends onOpenChat={openChat} />;
      case "notifs":
        return <Notifications />;
      case "profile":
        return profileMode === "edit" ? (
          <EditProfile onBack={() => setProfileMode("view")} />
        ) : (
          <Profile nickname={user!.nickname} onEdit={() => setProfileMode("edit")} onOpenProfile={openProfile} />
        );
      default:
        return null;
    }
  }

  const isChats = section === "chats" && !viewing;
  const showExplore = !isChats && (section === "feed" || section === "forums" || !!viewing);

  return (
    <div className="flex h-full bg-[var(--color-bg)]">
      <aside className="hidden md:flex flex-col w-[76px] xl:w-64 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-4">
        <button onClick={() => setSection("feed")} className="flex items-center gap-2.5 px-2 mb-6 h-10" aria-label="Inicio">
          <Logo size={30} />
          <span className="hidden xl:inline font-display text-lg font-bold tracking-tight">
            CROSS<span className="text-[var(--color-accent)]">·</span>GAMES
          </span>
        </button>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ id, label, icon: Icon }) => {
            const active = section === id && !viewing;
            const count = id === "chats" ? totalUnread : id === "notifs" ? notifUnread : 0;
            return (
              <button
                key={id}
                onClick={() => setSection(id)}
                title={label}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center gap-3 h-11 px-3 rounded-xl text-[15px] font-medium transition ${
                  active ? "text-[var(--color-text)]" : "text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)]"
                }`}
              >
                {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-[var(--color-surface-2)] border border-[var(--color-border-strong)]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                {active && <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-full bg-[var(--color-accent)]" />}
                <span className="relative">
                  <Icon size={22} strokeWidth={active ? 2.4 : 2} className={active ? "text-[var(--color-accent)]" : ""} />
                  <Badge n={count} />
                </span>
                <span className="relative hidden xl:inline">{label}</span>
              </button>
            );
          })}
        </nav>
        <div className="mt-auto flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--color-surface-2)] transition">
          <button onClick={() => setSection("profile")} className="flex items-center gap-3 min-w-0 flex-1 text-left">
            <Avatar name={user!.nickname} url={myAvatar} size="sm" online />
            <span className="hidden xl:block min-w-0">
              <span className="block text-sm font-semibold truncate">{user!.nickname}</span>
              <span className="block text-xs text-[var(--color-green)]">En línea</span>
            </span>
          </button>
          <button onClick={() => void logout()} title="Cerrar sesión" aria-label="Cerrar sesión" className="hidden xl:flex p-2 rounded-lg text-[var(--color-muted)] hover:text-[var(--color-red)]">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="md:hidden flex items-center justify-between h-14 px-4 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="flex items-center gap-2">
            <Logo size={26} />
            <span className="font-display font-bold">
              CROSS<span className="text-[var(--color-accent)]">·</span>GAMES
            </span>
          </div>
          <button onClick={() => void logout()} aria-label="Cerrar sesión" className="p-2 text-[var(--color-muted)]">
            <LogOut size={18} />
          </button>
        </header>

        {steamMsg && (
          <div className="flex items-center gap-2 px-4 py-2 bg-[var(--color-surface-2)] text-sm border-b border-[var(--color-border)]">
            <span className="flex-1">{steamMsg}</span>
            <button onClick={() => setSteamMsg(null)} aria-label="Cerrar" className="text-[var(--color-muted)]"><X size={16} /></button>
          </div>
        )}

        <div className="flex-1 min-h-0">
          {isChats ? (
            <div className="h-full flex pb-16 md:pb-0">
              <aside className={`${chat || chatsPanel === "groups" ? "hidden lg:block" : "block"} w-full lg:w-80 shrink-0 bg-[var(--color-surface)] border-r border-[var(--color-border)] overflow-hidden`}>
                <ChatList activeId={chat?.conversationId} onOpenChat={(c) => { setChat(c); setChatsPanel("chat"); }} onManageGroups={() => setChatsPanel("groups")} />
              </aside>
              <main className={`${chat || chatsPanel === "groups" ? "flex" : "hidden lg:flex"} flex-1 min-w-0 flex-col`}>
                {chatsPanel === "groups" ? (
                  <div className="h-full overflow-y-auto p-6">
                    <Groups onOpenChat={openChat} />
                  </div>
                ) : chat ? (
                  <ChatView key={chat.conversationId} conversationId={chat.conversationId} title={chat.title} onBack={() => setChat(null)} />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full gap-3 text-[var(--color-muted)]">
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-[var(--color-surface-2)]">
                      <MessageCircle size={28} className="text-[var(--color-accent)]" />
                    </div>
                    <p className="font-semibold text-[var(--color-text)]">Tus mensajes</p>
                    <p className="text-sm">Elige un chat o crea un grupo con tu squad.</p>
                  </div>
                )}
              </main>
            </div>
          ) : (
            <div id="page-scroll" className="h-full overflow-y-auto">
              <div className={`mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 ${showExplore ? "max-w-6xl grid lg:grid-cols-[minmax(0,1fr)_300px] gap-8" : "max-w-3xl"}`}>
                <AnimatePresence mode="wait">
                  <motion.main
                    key={viewing ? `u:${viewing}` : section}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                    className="min-w-0"
                  >
                    {renderPage()}
                  </motion.main>
                </AnimatePresence>
                {showExplore && (
                  <aside className="hidden lg:block">
                    <div className="sticky top-6">
                      <ExplorePanel onOpenForum={openForum} onOpenProfile={openProfile} />
                    </div>
                  </aside>
                )}
              </div>
            </div>
          )}
        </div>

        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-6 h-16 border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
          {NAV.map(({ id, label, icon: Icon }) => {
            const active = section === id && !viewing;
            const count = id === "chats" ? totalUnread : id === "notifs" ? notifUnread : 0;
            return (
              <button key={id} onClick={() => setSection(id)} aria-label={label} className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${active ? "text-[var(--color-accent)]" : "text-[var(--color-muted)]"}`}>
                <span className="relative">
                  <Icon size={22} strokeWidth={active ? 2.4 : 2} />
                  <Badge n={count} />
                </span>
                {label}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
