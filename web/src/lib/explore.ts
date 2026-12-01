import type { Forum } from "./forum.ts";

export interface ExploreUser {
  id: string;
  nickname: string;
  avatar_url: string | null;
  country_code: string | null;
  games: string[];
  playing: string | null;
}

export interface Explore {
  trendingForums: Array<Forum & { recent: number }>;
  playingNow: ExploreUser[];
  suggested: ExploreUser[];
  topGames: Array<{ game: string; players: number }>;
}

export interface Stats {
  users: number;
  posts: number;
  threads: number;
  forums: number;
  comments: number;
  online: number;
}
