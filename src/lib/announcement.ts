/** localStorage key holding the id of the announcement the person closed. */
export const ANNOUNCEMENT_KEY = "js-announcement-closed";

/** <html> attribute that carries that id, so CSS can hide a closed announcement. */
export const ANNOUNCEMENT_ATTR = "data-announcement-closed";

/**
 * A short id for one announcement: same text and link, same id. Editing either in the
 * CMS gives a new id, so a changed announcement shows again to people who closed the old one.
 */
export function announcementId(text: string, href: string): string {
  let h = 5381;
  for (const ch of `${text.trim()}|${href.trim()}`) h = ((h * 33) ^ ch.codePointAt(0)!) >>> 0;
  return h.toString(36);
}

/** Runs in the root layout before paint: copies the closed id onto <html>. */
export const ANNOUNCEMENT_SCRIPT = `(function(){try{var v=localStorage.getItem(${JSON.stringify(
  ANNOUNCEMENT_KEY,
)});if(v&&/^[a-z0-9]+$/.test(v))document.documentElement.setAttribute(${JSON.stringify(
  ANNOUNCEMENT_ATTR,
)},v)}catch(e){}})();`;
