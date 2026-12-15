/// --------------------------------------------------
/// utils/yourTools.ts
/// --------------------------------------------------
/// The starred and recently used tools, as lists of slugs.
///
/// Pure list handling, kept apart from `composables/useYourTools.ts` so it
/// can be tested in plain Node; the composable is the part that touches
/// localStorage.
///
/// Stored as comma-separated slugs rather than JSON, for the reason the
/// theme and the typing bests are scalar keys: nothing to parse means
/// nothing that can throw, and a hand-edited or half-written value reads
/// back as the slugs that still make sense rather than as an error. Slugs
/// are kebab-case, so a comma can never be part of one.
///
/// Auto-imported by Nuxt. Tests import it relatively (see test/unit).
/// --------------------------------------------------

import { TOOLS, type ToolEntry } from "./tools"

export const STARRED_STORAGE_KEY = "ma-starred"
export const RECENT_STORAGE_KEY = "ma-recent"

/// How many recent tools are remembered. More than are shown, so starring
/// one of the shown ones — which moves it out of the recent row — lets the
/// next one up take its place instead of the row shrinking.
export const RECENT_LIMIT = 8

/// How many recent tools the home page shows after the starred ones.
export const RECENT_SHOWN = 4

const KNOWN_SLUGS = new Set(TOOLS.map((tool) => tool.slug))

/**
 * Read a stored list back, keeping only slugs that are tools today.
 *
 * A removed or renamed tool simply drops out, as do duplicates and empty
 * entries. Order is kept: it is the order things were starred, or the
 * order they were last used.
 */
export function parseSlugList(raw: string | null): string[] {
   if (raw === null) return []

   const slugs = raw.split(",").map((slug) => slug.trim()).filter((slug) => KNOWN_SLUGS.has(slug))

   return [...new Set(slugs)]
}

export function serialiseSlugList(slugs: readonly string[]): string {
   return slugs.join(",")
}

/**
 * Star a tool, or unstar it if it already is.
 *
 * A new star goes on the end rather than the front, so the tools already
 * starred keep their places on the home page — the row is something you
 * learn by position, and a new star shouldn't shuffle it.
 */
export function toggleSlug(starred: readonly string[], slug: string): string[] {
   return starred.includes(slug) ? starred.filter((entry) => entry !== slug) : [...starred, slug]
}

/** Move a tool to the front of the recent list, keeping it to `limit`. */
export function withVisit(recent: readonly string[], slug: string, limit = RECENT_LIMIT): string[] {
   return [slug, ...recent.filter((entry) => entry !== slug)].slice(0, limit)
}

export interface YourToolsRow {
   starred: ToolEntry[]
   recent: ToolEntry[]
}

/**
 * What the home page's row shows: every starred tool, then the most recent
 * ones that aren't starred, up to `shown` of them.
 *
 * Starred tools are left out of the recent part rather than shown twice.
 * A slug that isn't a tool is skipped, so a stale list can only ever make
 * the row shorter, never break it.
 */
export function yourToolsRow(starred: readonly string[], recent: readonly string[], shown = RECENT_SHOWN): YourToolsRow {
   const bySlug = new Map(TOOLS.map((tool) => [tool.slug, tool]))
   const lookup = (slugs: readonly string[]): ToolEntry[] => slugs.flatMap((slug) => bySlug.get(slug) ?? [])

   return {
      starred: lookup(starred),
      recent: lookup(recent.filter((slug) => !starred.includes(slug)).slice(0, shown)),
   }
}
