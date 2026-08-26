import { useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const CLOSED_KEY = 'dbx_announcement_closed';

/**
 * Live announcement bar state, read from Firestore (settings/announcement_bar).
 * Dismissal is remembered per announcement TEXT: closing stores the text in
 * localStorage; when the admin changes the text the bar shows itself again.
 */
export function useAnnouncementBar() {
  const { announcementBar } = useAuth();

  const [dismissedText, setDismissedText] = useState<string | null>(() => {
    try {
      return localStorage.getItem(CLOSED_KEY);
    } catch {
      return null;
    }
  });

  const text = announcementBar?.text || '';
  const visible = Boolean(announcementBar?.enabled && text && text !== dismissedText);

  const dismiss = useCallback(() => {
    if (!text) return;
    try {
      localStorage.setItem(CLOSED_KEY, text);
    } catch {
      /* storage unavailable — the bar simply stays open */
    }
    setDismissedText(text);
  }, [text]);

  return { data: announcementBar, text, visible, dismiss };
}
