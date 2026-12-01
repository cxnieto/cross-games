import { useEffect, useState } from "react";
import { ArrowLeft, Gamepad2, Languages, MessageCircle, Pencil, UserPlus, Check } from "lucide-react";
import { api, ApiError, mediaUrl } from "../lib/api.ts";
import { type PublicProfile } from "../lib/profile.ts";
import { type Post, type PostsPage } from "../lib/feed.ts";
import { type PublicSteam } from "../lib/integrations.ts";
import { PostCard } from "../components/PostCard.tsx";
import { Alert, Avatar, Button, Flag, Skeleton, gradientFor } from "../components/ui.tsx";

const LANG_NAMES: Record<string, string> = { es: "Español", en: "English", pt: "Português", fr: "Français", de: "Deutsch", it: "Italiano", ja: "日本語" };

export function Profile({
  nickname,
  onEdit,
  onBack,
  onMessage,
  onOpenProfile,
}: {
  nickname: string;
  onEdit?: () => void;
  onBack?: () => void;
  onMessage?: (nickname: string) => void;
  onOpenProfile?: (nickname: string) => void;
}) {
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [steam, setSteam] = useState<PublicSteam | null>(null);
  const [error, setError] = useState("");
  const [requested, setRequested] = useState(false);

  useEffect(() => {
    setProfile(null);
    setPosts(null);
    setRequested(false);
    api.get<PublicProfile>(`/users/${nickname}`).then(setProfile).catch((err) => setError(err instanceof ApiError ? "Perfil no encontrado." : "Error inesperado."));
    api.get<PostsPage>(`/users/${nickname}/posts?limit=20`).then((p) => setPosts(p.posts)).catch(() => setPosts([]));
    api.get<PublicSteam>(`/users/${nickname}/steam`).then(setSteam).catch(() => setSteam(null));
  }, [nickname]);

  async function addFriend() {
    setRequested(true);
    try {
      await api.post("/friends/request", { nickname });
    } catch (err) {
      if (!(err instanceof ApiError && err.code === "already_friends")) setRequested(false);
    }
  }

  if (error) return <Alert kind="error">{error}</Alert>;

  return (
    <div>
      {onBack && (
        <button onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]">
          <ArrowLeft size={16} /> Volver
        </button>
      )}
      <div className="rounded-2xl overflow-hidden bg-[var(--color-surface)] border border-[var(--color-border)]">
        <div className="relative h-40 sm:h-52" style={{ background: gradientFor(nickname + "banner", 120) }}>
          {profile?.banner_url && <img src={mediaUrl(profile.banner_url)} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          <div className="absolute inset-0 bg-grid opacity-50" />
        </div>
        <div className="px-5 sm:px-6 pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4 -mt-14">
            <Avatar url={profile?.avatar_url} name={nickname} size="xl" ring />
            <div className="flex gap-2 pb-1">
              {onEdit ? (
                <Button variant="soft" block={false} onClick={onEdit}>
                  <Pencil size={16} /> Editar perfil
                </Button>
              ) : (
                <>
                  <Button variant="soft" block={false} onClick={() => onMessage?.(nickname)}>
                    <MessageCircle size={16} /> Mensaje
                  </Button>
                  <Button block={false} onClick={() => void addFriend()} disabled={requested}>
                    {requested ? <Check size={16} /> : <UserPlus size={16} />} {requested ? "Solicitud enviada" : "Agregar"}
                  </Button>
                </>
              )}
            </div>
          </div>

          {!profile ? (
            <Skeleton className="mt-4 h-24" />
          ) : (
            <>
              <h1 className="mt-3 font-display text-3xl font-bold flex items-center gap-3">
                {profile.nickname}
                <Flag code={profile.country_code} className="h-5" />
                {profile.is_adult && <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-[rgb(189_147_249/0.15)] text-[var(--color-purple)] border border-[rgb(189_147_249/0.35)]">18+</span>}
              </h1>

              {steam?.now_playing && (
                <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[rgb(80_250_123/0.1)] border border-[rgb(80_250_123/0.3)] text-sm">
                  <span className="relative flex w-2 h-2">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--color-green)] opacity-75 animate-ping" />
                    <span className="relative inline-flex rounded-full w-2 h-2 bg-[var(--color-green)]" />
                  </span>
                  Jugando a <strong>{steam.now_playing}</strong>
                </div>
              )}

              {profile.description && <p className="mt-3 max-w-2xl text-[var(--color-text)]/90">{profile.description}</p>}

              <div className="mt-5 grid sm:grid-cols-2 gap-4">
                {profile.games.length > 0 && (
                  <div>
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                      <Gamepad2 size={14} /> Juegos
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {profile.games.map((g) => (
                        <span key={g} className="text-sm px-3 py-1 rounded-full bg-[var(--color-surface-2)] border border-[var(--color-border)]">
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {profile.languages.length > 0 && (
                  <div>
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                      <Languages size={14} /> Idiomas
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {profile.languages.map((l) => (
                        <span key={l} className="text-sm px-3 py-1 rounded-full bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-muted)]">
                          {LANG_NAMES[l] ?? l.toUpperCase()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <h2 className="mt-8 mb-4 font-display text-xl font-bold">Publicaciones</h2>
      {posts === null ? (
        <Skeleton className="h-36" />
      ) : posts.length === 0 ? (
        <p className="text-sm text-[var(--color-muted)]">Sin publicaciones todavía.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} onOpenProfile={onOpenProfile} onDeleted={(id) => setPosts((prev) => prev?.filter((x) => x.id !== id) ?? prev)} />
          ))}
        </div>
      )}
    </div>
  );
}
