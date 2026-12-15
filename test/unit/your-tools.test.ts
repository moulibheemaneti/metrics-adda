import { describe, expect, it } from "vitest"
import { TOOLS } from "../../app/utils/tools"
import {
   RECENT_LIMIT,
   RECENT_SHOWN,
   parseSlugList,
   serialiseSlugList,
   toggleSlug,
   withVisit,
   yourToolsRow,
} from "../../app/utils/yourTools"

/// The starred and recent lists are hand-editable strings in localStorage,
/// so most of what matters is that anything stored — stale, duplicated or
/// half-written — reads back as a list that can't break the home page.

const slugs = TOOLS.map((tool) => tool.slug)
const [first = "", second = "", third = "", fourth = "", fifth = "", sixth = ""] = slugs

describe("parseSlugList", () => {
   it("reads nothing stored as an empty list", () => {
      expect(parseSlugList(null)).toEqual([])
      expect(parseSlugList("")).toEqual([])
   })

   it("keeps known slugs in their stored order", () => {
      expect(parseSlugList(`${third},${first},${second}`)).toEqual([third, first, second])
   })

   it("drops slugs that aren't tools, so a removed tool just disappears", () => {
      expect(parseSlugList(`${first},not-a-tool,${second}`)).toEqual([first, second])
   })

   it("drops duplicates, empty entries and stray spaces", () => {
      expect(parseSlugList(` ${first} ,,${second},${first}, `)).toEqual([first, second])
   })

   it("round-trips through serialiseSlugList", () => {
      const list = [second, fourth, first]

      expect(parseSlugList(serialiseSlugList(list))).toEqual(list)
   })
})

describe("toggleSlug", () => {
   it("adds a new star at the end, keeping the others in place", () => {
      expect(toggleSlug([first, second], third)).toEqual([first, second, third])
   })

   it("removes a star that is already there", () => {
      expect(toggleSlug([first, second, third], second)).toEqual([first, third])
   })

   it("does not change the list it was given", () => {
      const starred = [first]

      toggleSlug(starred, second)

      expect(starred).toEqual([first])
   })
})

describe("withVisit", () => {
   it("puts the visited tool first", () => {
      expect(withVisit([first, second], third)).toEqual([third, first, second])
   })

   it("moves a tool already in the list rather than repeating it", () => {
      expect(withVisit([first, second, third], third)).toEqual([third, first, second])
   })

   it(`keeps at most ${RECENT_LIMIT} tools, dropping the oldest`, () => {
      const full = slugs.slice(0, RECENT_LIMIT)
      const next = withVisit(full, slugs[RECENT_LIMIT] ?? "")

      expect(next).toHaveLength(RECENT_LIMIT)
      expect(next[0]).toBe(slugs[RECENT_LIMIT])
      expect(next).not.toContain(full.at(-1))
   })
})

describe("yourToolsRow", () => {
   const names = (entries: { slug: string }[]): string[] => entries.map((entry) => entry.slug)

   it("is empty when nothing is starred or recent", () => {
      expect(yourToolsRow([], [])).toEqual({ starred: [], recent: [] })
   })

   it("keeps starred tools in the order they were starred", () => {
      expect(names(yourToolsRow([third, first], []).starred)).toEqual([third, first])
   })

   it("leaves starred tools out of the recent part", () => {
      const row = yourToolsRow([second], [first, second, third])

      expect(names(row.starred)).toEqual([second])
      expect(names(row.recent)).toEqual([first, third])
   })

   it(`shows at most ${RECENT_SHOWN} recent tools`, () => {
      const row = yourToolsRow([], [first, second, third, fourth, fifth, sixth])

      expect(names(row.recent)).toEqual([first, second, third, fourth].slice(0, RECENT_SHOWN))
   })

   it("lets the next recent tool move up when a shown one is starred", () => {
      const recent = [first, second, third, fourth, fifth]
      const row = yourToolsRow([second], recent)

      expect(names(row.recent)).toEqual([first, third, fourth, fifth])
   })

   it("skips slugs that aren't tools", () => {
      const row = yourToolsRow(["gone", first], ["also-gone", second])

      expect(names(row.starred)).toEqual([first])
      expect(names(row.recent)).toEqual([second])
   })

   it("gives back full tool entries with paths", () => {
      const [entry] = yourToolsRow([first], []).starred

      expect(entry?.path).toBe(TOOLS[0]?.path)
   })
})
