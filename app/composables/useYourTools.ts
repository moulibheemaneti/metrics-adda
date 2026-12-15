/// --------------------------------------------------
/// composables/useYourTools.ts
/// --------------------------------------------------
/// Starred and recently used tools, kept in this browser's localStorage.
///
/// The lists live in `useState` so every star on a page — twenty-odd on
/// the home page — and the home page's "Your tools" row read one copy, and
/// a star pressed on a card shows up in the row above it at once.
///
/// They start empty on the server and on the client alike, and are only
/// read from storage by `plugins/your-tools.client.ts` once the page has
/// hydrated. Reading them any earlier would render a starred card filled
/// on the client and empty in the server's HTML, which Vue reports as a
/// hydration mismatch and patches by re-rendering. `ready` says whether
/// that has happened, so a star can stay out of sight until it knows its
/// own state rather than showing the wrong one first.
///
/// Every write reads storage afresh rather than trusting the state, so a
/// visit recorded before the first sync, or a star pressed in another tab,
/// is never overwritten with a stale copy.
///
/// Auto-imported by Nuxt.
/// --------------------------------------------------

/**
 * Read one list. Storage that throws — a browser blocking site data does
 * that on any access — reads as empty rather than taking the page down.
 */
function readList(key: string): string[] {
   try {
      return parseSlugList(localStorage.getItem(key))
   }
   catch {
      return []
   }
}

/**
 * Write one list, or remove the key when it is empty, so "nothing starred"
 * is the absence of the key — the state a first-time visitor is in, and
 * the one the head script in `nuxt.config.ts` tests for.
 *
 * A failed write is swallowed: the change still holds for this page view,
 * it just won't be there next time, which is the most a full or blocked
 * storage allows.
 */
function writeList(key: string, slugs: readonly string[]): void {
   try {
      if (slugs.length === 0) localStorage.removeItem(key)
      else localStorage.setItem(key, serialiseSlugList(slugs))
   }
   catch {
      // See above.
   }
}

export function useYourTools() {
   const starred = useState<string[]>("your-tools-starred", () => [])
   const recent = useState<string[]>("your-tools-recent", () => [])
   const ready = useState<boolean>("your-tools-ready", () => false)

   /** Adopt whatever is stored. Run once the page has hydrated. */
   const sync = (): void => {
      starred.value = readList(STARRED_STORAGE_KEY)
      recent.value = readList(RECENT_STORAGE_KEY)
      ready.value = true
   }

   const isStarred = (slug: string): boolean => starred.value.includes(slug)

   const toggleStar = (slug: string): void => {
      const next = toggleSlug(readList(STARRED_STORAGE_KEY), slug)

      writeList(STARRED_STORAGE_KEY, next)
      starred.value = next
   }

   /** Note that a tool was just opened. */
   const recordVisit = (slug: string): void => {
      const next = withVisit(readList(RECENT_STORAGE_KEY), slug)

      writeList(RECENT_STORAGE_KEY, next)
      recent.value = next
   }

   const clearRecent = (): void => {
      writeList(RECENT_STORAGE_KEY, [])
      recent.value = []
   }

   /** The home page's row: starred, then recent. */
   const row = computed(() => yourToolsRow(starred.value, recent.value))

   return { starred, recent, ready, row, sync, isStarred, toggleStar, recordVisit, clearRecent }
}
