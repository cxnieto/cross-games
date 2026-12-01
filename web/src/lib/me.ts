import { useEffect, useState } from "react";
import { api } from "./api.ts";
import type { PublicProfile } from "./profile.ts";

const EVENT = "cg:profile-updated";

export function notifyProfileUpdated(): void {
  window.dispatchEvent(new Event(EVENT));
}

export function useMyAvatar(nickname: string | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!nickname) return;
    const load = () => api.get<PublicProfile>(`/users/${nickname}`).then((p) => setUrl(p.avatar_url)).catch(() => undefined);
    void load();
    window.addEventListener(EVENT, load);
    return () => window.removeEventListener(EVENT, load);
  }, [nickname]);
  return url;
}
