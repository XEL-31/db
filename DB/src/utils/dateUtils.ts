/**
 * Formats a timestamp into human-readable Turkish relative time.
 * Dynamic: "Az önce", "5 dk önce", "2 saat önce", "Dün", "3 gün önce", "12 May 2026"
 */
export function formatRelativeTime(timestamp: number | string | undefined | null): string {
  if (!timestamp) return 'Az önce';

  const time = typeof timestamp === 'string' ? new Date(timestamp).getTime() : timestamp;
  if (isNaN(time) || time <= 0) return 'Az önce';

  const now = Date.now();
  const diffSec = Math.floor((now - time) / 1000);

  if (diffSec < 45) {
    return 'Az önce';
  }

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${diffMin} dk önce`;
  }

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `${diffHours} saat önce`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) {
    return 'Dün';
  }
  if (diffDays < 7) {
    return `${diffDays} gün önce`;
  }
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks} hafta önce`;
  }

  const date = new Date(time);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}
