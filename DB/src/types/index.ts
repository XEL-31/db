export interface GithubSubtitle {
  key: string;
  label: string;
  url: string;
}

export interface GithubSource {
  key: string;
  label: string;
  url: string;
}

export interface GithubMovie {
  tmdb_id: number;
  video: string;
  video_720?: string;
  video_1080?: string;
  subtitle_tr?: string;
  subtitle_en?: string;
  subtitle_forced?: string;
  subtitle_cc?: string;
  subtitles?: GithubSubtitle[];
  sources?: GithubSource[];
  audios?: any[];
  servers?: any[];
  added_at?: string;
  title?: string;
  poster_path?: string;
  year?: string;
  vote_average?: number;
  overview?: string;
}

export interface GithubEpisode {
  episode: number;
  name: string;
  video: string;
  subtitle_tr?: string;
  subtitle_en?: string;
  subtitle_forced?: string;
  subtitle_cc?: string;
  subtitles?: GithubSubtitle[];
  sources?: GithubSource[];
  audios?: any[];
  servers?: any[];
  added_at?: string;
  overview?: string;
  still_path?: string;
  runtime?: number;
  vote_average?: number;
}

export interface GithubSeries {
  tmdb_id: number;
  name: string;
  poster_path?: string;
  year?: string;
  vote_average?: number;
  overview?: string;
  seasons: {
    [seasonKey: string]: GithubEpisode[];
  };
}

export interface TMDBCast {
  id: number;
  name: string;
  original_name: string;
  character: string;
  profile_path: string | null;
  popularity?: number;
  known_for_department?: string;
}

export interface TMDBVideo {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
}

export interface TMDBGenre {
  id: number;
  name: string;
}

export interface TMDBSeasonInfo {
  air_date: string;
  episode_count: number;
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  season_number: number;
  vote_average: number;
}

export interface UnifiedMedia {
  id: number;
  tmdb_id: number;
  title: string;
  original_title?: string;
  overview: string;
  tagline?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  vote_count?: number;
  release_date?: string;
  first_air_date?: string;
  year: string;
  genres: TMDBGenre[];
  genre_ids?: number[];
  runtime?: number;
  number_of_seasons?: number;
  number_of_episodes?: number;
  media_type: 'movie' | 'tv';
  isPlayable: boolean;
  stream_url?: string;
  stream_url_720?: string;
  stream_url_1080?: string;
  subtitle_tr?: string;
  subtitle_en?: string;
  subtitle_forced?: string;
  subtitle_cc?: string;
  subtitles?: GithubSubtitle[];
  sources?: GithubSource[];
  audios?: any[];
  servers?: any[];
  seasons?: { [seasonKey: string]: GithubEpisode[] };
  tmdb_seasons?: TMDBSeasonInfo[];
  credits?: { cast: TMDBCast[]; crew: any[] };
  videos?: { results: TMDBVideo[] };
  similar?: { results: any[] };
  recommendations?: { results: any[] };
  added_at?: string;
  budget?: number;
  revenue?: number;
  status?: string;
}

export interface ActiveVideoState {
  media: UnifiedMedia;
  videoUrl: string;
  backupUrls?: string[];
  title: string;
  subtitleUrl?: string;
  subtitleTrUrl?: string;
  subtitleEnUrl?: string;
  subtitleForcedUrl?: string;
  subtitleCcUrl?: string;
  subtitles?: GithubSubtitle[];
  sources?: GithubSource[];
  servers?: any[];
  isSeries?: boolean;
  seasonKey?: string;
  seasonNumber?: number;
  episodeNumber?: number;
  episodeTitle?: string;
  allEpisodes?: GithubEpisode[];
  initialTime?: number;
}

export interface WatchHistoryItem {
  id: string;
  mediaId: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  timestamp: number;
  duration: number;
  progress: number;
  lastWatched: number;
  mediaType: 'movie' | 'tv';
  seasonNumber?: number;
  episodeNumber?: number;
  episodeTitle?: string;
  videoUrl?: string;
}

export interface ToastNotification {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

export interface ActorDetails {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  place_of_birth: string | null;
  profile_path: string | null;
  known_for_department: string;
  movie_credits?: {
    cast: Array<{
      id: number;
      title: string;
      poster_path: string | null;
      vote_average: number;
      release_date: string;
      character: string;
    }>;
  };
  tv_credits?: {
    cast: Array<{
      id: number;
      name: string;
      poster_path: string | null;
      vote_average: number;
      first_air_date: string;
      character: string;
    }>;
  };
}
