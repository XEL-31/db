import type {
  GithubMovie,
  GithubSeries,
  UnifiedMedia,
  ActorDetails,
  TMDBGenre
} from '../types';

export const TMDB_API_KEY = 'e1aa5e5aa4c4cd82819be3922a0900ff';
export const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
export const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

export const GITHUB_MOVIES_URL = 'https://raw.githubusercontent.com/lexperinc/movies-data/main/movies.json';
export const GITHUB_SERIES_URL = 'https://raw.githubusercontent.com/lexperinc/movies-data/main/series.json';

// Static fallback data matching repository
export const FALLBACK_GITHUB_MOVIES: GithubMovie[] = [
  {
    tmdb_id: 9799,
    video: "https://s7.imagebin.pics/mv/EzSmqP5uozDhqTuyYxM1pzyiqKZhIT9erJ8hEUWcMaDhZwNjAv5PoUIlLKxhZGN4ZUNhESIOGNd0zxnJ1uM2IvnJ4hpTywpjs0xi7vr1",
    video_720: "",
    video_1080: "",
    subtitle_tr: "",
    subtitle_en: "",
    added_at: "2026-04-10T19:23:31.073Z",
    title: "Hızlı ve Öfkeli",
    poster_path: "/zA9pwvMF3oebsypZkDVHBmlzxwf.jpg",
    year: "2001",
    vote_average: 7.003
  },
  {
    tmdb_id: 1726,
    video: "https://s1.imagescdns.pics/mr/ETIgnKVhDJEuoF4kYwRjBQOjYxEIDHjd0zxnJ1uM2ImL2Ehpl5jnJAms0xi1vr1",
    video_720: "",
    video_1080: "",
    subtitle_tr: "",
    subtitle_en: "",
    added_at: "2026-04-11T15:07:40.914Z",
    title: "Iron Man",
    poster_path: "/3o2TSP446Scw0d0m6qXlR8MYFO9.jpg",
    year: "2008",
    vote_average: 7.657
  },
  {
    tmdb_id: 584,
    video: "https://s1.seeshare.pics/mq/EzSmqP4lYxM1pzyiqKZhZwNjZl5PoUIlLKxhZGN4ZUNhESIOGNd0zxp2Iyp2uupzHhpTywpjs0xi1vr1",
    video_720: "",
    video_1080: "",
    subtitle_tr: "https://s1.imgz.me/m4/EzSmqP4lYxM1pzyiqKZhZwNjZl5PoUIlLKxhZGN4ZUNhESIOGN/tur-1-default.vtt",
    subtitle_en: "",
    added_at: "2026-04-12T12:46:04.232Z",
    title: "Daha Hızlı Daha Öfkeli",
    poster_path: "/y2lQw2jAEFTVVvxMHQPbmRAJ2pP.jpg",
    year: "2003",
    vote_average: 6.518
  },
  {
    tmdb_id: 1858,
    video: "https://s15.imgmania.org/mb/IUWuoaAzo3WgMKWmYwVjZQphDzk1pzS5YwRjBQOjYxEIDHkGH1ZkH1Zd0zxnJ1aoJShnJRho3Was0xi15vr1",
    video_720: "",
    video_1080: "",
    subtitle_tr: "",
    subtitle_en: "",
    added_at: "2026-04-14T14:38:41.790Z",
    title: "Transformers",
    poster_path: "/6yWu6GC2kbfh9nEzyh1VFA0SyNY.jpg",
    year: "2007",
    vote_average: 6.823
  },
  {
    tmdb_id: 324857,
    title: "Örümcek Adam: Örümcek Evreninde",
    poster_path: "/ii2MsmBmTL5kQuvBRCtKokUAF8v.jpg",
    year: "2018",
    vote_average: 8.4,
    overview: "Brooklyn'de yaşayan Miles Morales isimli bir gencin hikayesini izleyeceğimiz filmde, farklı bir evrende Spider-Man olmaya hazırlanan küçük bir çocuğun Peter Parker ile tanışması konu alınıyor.",
    video: "https://s20.imagescdns.pics/mp/G3W1oJAynl5OMTSgYx9lqJ1wMJfhEKMlMJ5cozEyYyAjnJEypv5ALJ4hFJ50ol5HnTHhH3OcMTIlYyMypaAyYwVjZGthZGN4ZUNhEUIuoNd0zxnJ1uM2ImL2Ehpl5jnJAms0xi20vr1",
    video_720: "",
    video_1080: "",
    subtitle_tr: "",
    subtitle_en: "",
    added_at: "2026-05-03T22:51:48.560Z"
  }
];

export const FALLBACK_GITHUB_SERIES: GithubSeries[] = [
  {
    tmdb_id: 40075,
    name: "Esrarengiz Kasaba",
    poster_path: "/6kWUl4Rfvomz9VBsjzDsuQ3ZvrG.jpg",
    year: "2012",
    vote_average: 8.6,
    seasons: {
      s1: [
        {
          episode: 1,
          name: "Turist Tuzağı",
          video: "https://vs21.photomag.biz/v/Gravity.Falls.S01E01.1080p.BluRay.x264.TR.ENG.FilmbolSeries/master.m3u8",
          subtitle_tr: "",
          subtitle_en: "",
          added_at: "2026-05-03T21:44:41.980Z",
          overview: "İkiz kardeşler Dipper ve Mabel Pines, yaz tatillerini geçirmek üzere Büyük Amca Stan'in Gravity Falls'daki gizemli Mystery Shack'ine giderler. Dipper ormanda gizemli bir günlük keşfeder.",
          still_path: "/ue9a9TEnZ3u5G83QZGxOfh78mg8.jpg",
          runtime: 22,
          vote_average: 8.1
        },
        {
          episode: 2,
          name: "Gobblewonker Efsanesi",
          video: "https://vs21.photomag.biz/v/Gravity.Falls.S01E02.1080p.BluRay.x264.TR.ENG.FilmbolSeries/master.m3u8",
          subtitle_tr: "",
          subtitle_en: "",
          added_at: "2026-05-03T21:47:41.228Z",
          overview: "Dipper, Mabel ve Soos, göldeki efsanevi deniz canavarı Gobblewonker'ı bulup fotoğrafını çekerek büyük canavar avı ödülünü kazanmak için tekne gezisine çıkarlar.",
          still_path: "/9e17jiaO8BihsendSvSVpC6D1uR.jpg",
          runtime: 23,
          vote_average: 7.7
        }
      ]
    }
  }
];

export const getImageUrl = (
  path: string | null | undefined,
  size: 'w185' | 'w300' | 'w500' | 'w780' | 'w1280' | 'original' = 'w300'
): string => {
  if (!path) {
    return 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400&auto=format&fit=crop&q=75';
  }
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${TMDB_IMAGE_BASE}/${size}${path.startsWith('/') ? '' : '/'}${path}`;
};

export const getBackdropUrl = (path: string | null | undefined): string => {
  if (!path) {
    return 'https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=1920&auto=format&fit=crop&q=80';
  }
  return getImageUrl(path, 'w1280');
};

export const GENRES_MAP: Record<number, string> = {
  28: 'Aksiyon',
  12: 'Macera',
  16: 'Animasyon',
  35: 'Komedi',
  80: 'Suç',
  99: 'Belgesel',
  18: 'Dram',
  10751: 'Aile',
  14: 'Fantastik',
  36: 'Tarih',
  27: 'Korku',
  10402: 'Müzik',
  9648: 'Gizem',
  10749: 'Romantik',
  878: 'Bilim-Kurgu',
  10770: 'TV Film',
  53: 'Gerilim',
  10752: 'Savaş',
  37: 'Vahşi Batı'
};

// High speed in-memory and persistent metadata cache
const tmdbCache = new Map<string, any>();

async function cachedFetch(url: string, ttl = 3600000): Promise<any> {
  const cached = tmdbCache.get(url);
  if (cached && Date.now() - cached.time < ttl) {
    return cached.data;
  }

  // Check localStorage cache
  try {
    const local = localStorage.getItem(`tmdb_cache_${url}`);
    if (local) {
      const parsed = JSON.parse(local);
      if (Date.now() - parsed.time < ttl) {
        tmdbCache.set(url, parsed);
        return parsed.data;
      }
    }
  } catch {}

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    const entry = { time: Date.now(), data };
    tmdbCache.set(url, entry);
    try {
      localStorage.setItem(`tmdb_cache_${url}`, JSON.stringify(entry));
    } catch {}
    return data;
  } catch (err) {
    if (cached) return cached.data;
    throw err;
  }
}

// ALWAYS LIVE GitHub Fetcher (Zero CDN Cache)
export async function fetchGithubMovies(): Promise<GithubMovie[]> {
  try {
    const liveUrl = `${GITHUB_MOVIES_URL}?_t=${Date.now()}`;
    const res = await fetch(liveUrl, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && data.filmler && Array.isArray(data.filmler)) {
        return data.filmler;
      }
    }
  } catch (err) {
    console.warn('Live GitHub movies fetch fallback:', err);
  }
  return FALLBACK_GITHUB_MOVIES;
}

// ALWAYS LIVE GitHub Series Fetcher (Zero CDN Cache)
export async function fetchGithubSeries(): Promise<GithubSeries[]> {
  try {
    const liveUrl = `${GITHUB_SERIES_URL}?_t=${Date.now()}`;
    const res = await fetch(liveUrl, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && data.diziler && Array.isArray(data.diziler)) {
        return data.diziler;
      }
    }
  } catch (err) {
    console.warn('Live GitHub series fetch fallback:', err);
  }
  return FALLBACK_GITHUB_SERIES;
}

export async function fetchTMDBMovieDetails(id: number): Promise<any> {
  try {
    const trUrl = `${TMDB_BASE_URL}/movie/${id}?api_key=${TMDB_API_KEY}&language=tr-TR&append_to_response=credits,videos,recommendations,similar`;
    const trData = await cachedFetch(trUrl);

    if (!trData.overview) {
      try {
        const enUrl = `${TMDB_BASE_URL}/movie/${id}?api_key=${TMDB_API_KEY}&language=en-US`;
        const enData = await cachedFetch(enUrl);
        if (enData.overview) trData.overview = enData.overview;
        if (!trData.tagline && enData.tagline) trData.tagline = enData.tagline;
      } catch {
        // ignore
      }
    }

    return trData;
  } catch (err) {
    console.error(`Error fetching movie ${id}:`, err);
    return null;
  }
}

export async function fetchTMDBTVDetails(id: number): Promise<any> {
  try {
    const trUrl = `${TMDB_BASE_URL}/tv/${id}?api_key=${TMDB_API_KEY}&language=tr-TR&append_to_response=credits,videos,recommendations,similar`;
    const trData = await cachedFetch(trUrl);

    if (!trData.overview) {
      try {
        const enUrl = `${TMDB_BASE_URL}/tv/${id}?api_key=${TMDB_API_KEY}&language=en-US`;
        const enData = await cachedFetch(enUrl);
        if (enData.overview) trData.overview = enData.overview;
        if (!trData.tagline && enData.tagline) trData.tagline = enData.tagline;
      } catch {
        // ignore
      }
    }

    return trData;
  } catch (err) {
    console.error(`Error fetching TV ${id}:`, err);
    return null;
  }
}

export async function fetchSeasonEpisodes(tvId: number, seasonNumber: number): Promise<any[]> {
  try {
    const url = `${TMDB_BASE_URL}/tv/${tvId}/season/${seasonNumber}?api_key=${TMDB_API_KEY}&language=tr-TR`;
    const data = await cachedFetch(url);
    return data.episodes || [];
  } catch {
    return [];
  }
}

export async function fetchPersonDetails(personId: number): Promise<ActorDetails | null> {
  try {
    const url = `${TMDB_BASE_URL}/person/${personId}?api_key=${TMDB_API_KEY}&language=tr-TR&append_to_response=movie_credits,tv_credits`;
    const data = await cachedFetch(url);

    if (!data.biography) {
      try {
        const enData = await cachedFetch(`${TMDB_BASE_URL}/person/${personId}?api_key=${TMDB_API_KEY}&language=en-US`);
        if (enData.biography) data.biography = enData.biography;
      } catch {
        // ignore
      }
    }

    return data;
  } catch (err) {
    console.error(`Error fetching person ${personId}:`, err);
    return null;
  }
}

// Live Search TMDB (Used for fast multi search)
export async function searchTMDB(query: string): Promise<any[]> {
  if (!query.trim()) return [];
  try {
    const url = `${TMDB_BASE_URL}/search/multi?api_key=${TMDB_API_KEY}&language=tr-TR&query=${encodeURIComponent(query)}&page=1&include_adult=false`;
    const data = await cachedFetch(url, 300000);
    return (data.results || [])
      .filter((item: any) => item.media_type === 'movie' || item.media_type === 'tv')
      .map((item: any) => {
        const isMovie = item.media_type === 'movie' || !item.name;
        const title = isMovie ? item.title : item.name;
        const releaseDate = isMovie ? item.release_date : item.first_air_date;
        const year = releaseDate ? releaseDate.split('-')[0] : '2024';
        return {
          id: item.id,
          tmdb_id: item.id,
          title: title || 'İsimsiz',
          poster_path: item.poster_path,
          year: year,
          media_type: isMovie ? 'movie' : 'tv'
        };
      });
  } catch {
    return [];
  }
}

export function formatTMDBItem(item: any): UnifiedMedia {
  const isMovie = item.media_type === 'movie' || !item.name;
  const title = isMovie ? (item.title || item.original_title) : (item.name || item.original_name);
  const releaseDate = isMovie ? (item.release_date || '') : (item.first_air_date || '');
  const year = releaseDate ? releaseDate.split('-')[0] : '';

  const genres: TMDBGenre[] = (item.genres || []).map((g: any) => ({
    id: g.id,
    name: g.name || GENRES_MAP[g.id] || 'Film'
  }));

  if (genres.length === 0 && item.genre_ids) {
    item.genre_ids.forEach((gid: number) => {
      if (GENRES_MAP[gid]) {
        genres.push({ id: gid, name: GENRES_MAP[gid] });
      }
    });
  }

  return {
    id: item.id,
    tmdb_id: item.id,
    title: title || 'İsimsiz İçerik',
    original_title: isMovie ? item.original_title : item.original_name,
    overview: item.overview || 'Bu yapım 1080p Full HD ve Türkçe dublajlı olarak yayındadır.',
    tagline: item.tagline || '',
    poster_path: item.poster_path,
    backdrop_path: item.backdrop_path,
    vote_average: Number((item.vote_average || 0).toFixed(1)),
    vote_count: item.vote_count || 0,
    release_date: item.release_date,
    first_air_date: item.first_air_date,
    year: year || '2024',
    genres,
    genre_ids: item.genre_ids || genres.map(g => g.id),
    runtime: item.runtime || (item.episode_run_time ? item.episode_run_time[0] : undefined),
    number_of_seasons: item.number_of_seasons,
    number_of_episodes: item.number_of_episodes,
    media_type: isMovie ? 'movie' : 'tv',
    isPlayable: true,
    credits: item.credits,
    videos: item.videos,
    similar: item.similar,
    recommendations: item.recommendations,
    tmdb_seasons: item.seasons,
    budget: item.budget,
    revenue: item.revenue,
    status: item.status
  };
}

// Live Enriched GitHub Library
export async function getEnrichedGitHubLibrary(): Promise<{
  allPlayable: UnifiedMedia[];
  movies: UnifiedMedia[];
  series: UnifiedMedia[];
  playableMap: Map<number, UnifiedMedia>;
}> {
  // Always fetch latest live GitHub commits
  const [ghMovies, ghSeries] = await Promise.all([
    fetchGithubMovies(),
    fetchGithubSeries()
  ]);

  const playableMap = new Map<number, UnifiedMedia>();

  // Enrich Movies in parallel with cached TMDB metadata
  const enrichedMovies: UnifiedMedia[] = await Promise.all(
    ghMovies.map(async (gh) => {
      const tmdbData = await fetchTMDBMovieDetails(gh.tmdb_id);
      const base = tmdbData ? formatTMDBItem({ ...tmdbData, media_type: 'movie' }) : formatTMDBItem({
        id: gh.tmdb_id,
        title: gh.title,
        poster_path: gh.poster_path,
        vote_average: gh.vote_average,
        release_date: gh.year ? `${gh.year}-01-01` : '',
        overview: gh.overview || '',
        media_type: 'movie'
      });

      const workingStreamUrl = gh.servers?.[0]?.url || gh.video;

      const movieItem: UnifiedMedia = {
        ...base,
        title: gh.title || base.title,
        poster_path: gh.poster_path || base.poster_path,
        backdrop_path: base.backdrop_path || gh.poster_path || null,
        vote_average: gh.vote_average ? Number(gh.vote_average.toFixed(1)) : base.vote_average,
        overview: gh.overview || base.overview,
        year: gh.year || base.year,
        isPlayable: true,
        stream_url: workingStreamUrl,
        stream_url_720: gh.video_720,
        stream_url_1080: gh.video_1080,
        subtitle_tr: gh.subtitle_tr,
        subtitle_en: gh.subtitle_en,
        subtitle_forced: gh.subtitle_forced,
        subtitle_cc: gh.subtitle_cc,
        subtitles: gh.subtitles || (gh.subtitle_tr ? [{ key: 'tr', label: 'Türkçe', url: gh.subtitle_tr }] : []),
        sources: gh.sources || (workingStreamUrl ? [{ key: 'main', label: 'Ana Link', url: workingStreamUrl }] : []),
        audios: gh.audios || [],
        servers: gh.servers || [],
        added_at: gh.added_at,
        media_type: 'movie'
      };

      playableMap.set(movieItem.tmdb_id, movieItem);
      return movieItem;
    })
  );

  // Enrich Series in parallel with cached TMDB metadata
  const enrichedSeries: UnifiedMedia[] = await Promise.all(
    ghSeries.map(async (gh) => {
      const tmdbData = await fetchTMDBTVDetails(gh.tmdb_id);
      const base = tmdbData ? formatTMDBItem({ ...tmdbData, media_type: 'tv' }) : formatTMDBItem({
        id: gh.tmdb_id,
        name: gh.name,
        poster_path: gh.poster_path,
        vote_average: gh.vote_average,
        first_air_date: gh.year ? `${gh.year}-01-01` : '',
        media_type: 'tv'
      });

      let enrichedSeasons = { ...gh.seasons };
      try {
        // Enrich ALL seasons (s1, s2, s3, s4, s5, etc.)
        const seasonKeys = Object.keys(enrichedSeasons);
        await Promise.all(
          seasonKeys.map(async (sKey) => {
            const seasonNum = parseInt(sKey.replace(/\D/g, ''), 10) || 1;
            const tmdbSeasonEpisodes = await fetchSeasonEpisodes(gh.tmdb_id, seasonNum);
            if (tmdbSeasonEpisodes && tmdbSeasonEpisodes.length > 0 && enrichedSeasons[sKey]) {
              enrichedSeasons[sKey] = enrichedSeasons[sKey].map((ep) => {
                const tmdbEp = tmdbSeasonEpisodes.find((e) => e.episode_number === ep.episode);
                return {
                  ...ep,
                  name: ep.name || (tmdbEp ? tmdbEp.name : `Bölüm ${ep.episode}`),
                  overview: tmdbEp?.overview || ep.overview || '',
                  still_path: tmdbEp?.still_path || ep.still_path || base.backdrop_path || '',
                  runtime: tmdbEp?.runtime || ep.runtime || 22,
                  vote_average: tmdbEp?.vote_average ? Number(tmdbEp.vote_average.toFixed(1)) : ep.vote_average || 8.0
                };
              });
            }
          })
        );
      } catch (err) {
        console.warn('Could not enrich episodes:', err);
      }

      const seriesItem: UnifiedMedia = {
        ...base,
        title: gh.name || base.title,
        poster_path: gh.poster_path || base.poster_path,
        backdrop_path: base.backdrop_path || gh.poster_path || null,
        vote_average: gh.vote_average ? Number(gh.vote_average.toFixed(1)) : base.vote_average,
        year: gh.year || base.year,
        isPlayable: true,
        seasons: enrichedSeasons,
        media_type: 'tv'
      };

      playableMap.set(seriesItem.tmdb_id, seriesItem);
      return seriesItem;
    })
  );

  const allPlayable = [...enrichedMovies, ...enrichedSeries];

  return {
    allPlayable,
    movies: enrichedMovies,
    series: enrichedSeries,
    playableMap
  };
}
