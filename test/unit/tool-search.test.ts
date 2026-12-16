import { describe, expect, it } from "vitest"
// Relative, not aliased: these tests run in plain Node.
import { COPY } from "../../app/utils/copy"
import { normaliseSearchText, searchTools } from "../../app/utils/toolSearch"
import { TOOLS } from "../../app/utils/tools"

/** The slug of the best match, which is what Enter opens. */
const top = (query: string): string | undefined => searchTools(query)[0]?.slug

const slugs = (query: string): string[] => searchTools(query).map((tool) => tool.slug)

describe("normaliseSearchText", () => {
   it("lowercases and collapses punctuation to single spaces", () => {
      expect(normaliseSearchText("  km/h → MPH!! ")).toBe("km h mph")
   })

   it("drops accents, so either spelling of a word compares equal", () => {
      expect(normaliseSearchText("Métres")).toBe("metres")
   })

   /// The compatibility forms are what a page shows and nobody types:
   /// the tagline says "m²", the visitor types "m2".
   it("folds superscripts into plain digits", () => {
      expect(normaliseSearchText("m²")).toBe("m2")
   })
})

describe("searchTools", () => {
   it("lists every tool, in registry order, for an empty query", () => {
      expect(slugs("")).toEqual(TOOLS.map((tool) => tool.slug))
      expect(slugs("   ")).toEqual(TOOLS.map((tool) => tool.slug))
   })

   it("treats a query of punctuation alone as empty", () => {
      expect(slugs("??")).toEqual(TOOLS.map((tool) => tool.slug))
   })

   it("finds nothing for words no tool contains", () => {
      expect(searchTools("zzzz")).toEqual([])
   })

   /// The reason keywords exist: none of these words is in a tool's name.
   it.each([
      ["lbs", "weight-converter"],
      ["kg to lb", "weight-converter"],
      ["sha256", "hash-generator"],
      ["checksum", "hash-generator"],
      ["guid", "uuid-generator"],
      ["wpm", "typing-speed-test"],
      ["dob", "age-calculator"],
      ["kmh", "speed-converter"],
      ["sq ft", "area-converter"],
      ["calories", "bmi-calculator"],
      ["noise", "decibel-meter"],
      ["dummy text", "lorem-ipsum-generator"],
   ])("finds %j by keyword", (query, slug) => {
      expect(top(query)).toBe(slug)
   })

   it("ignores case", () => {
      expect(top("CELSIUS")).toBe("temperature-converter")
   })

   it("matches the start of a word as it is typed", () => {
      expect(top("temp")).toBe("temperature-converter")
      expect(top("pass")).toBe("password-generator")
   })

   it("needs every word of the query to land somewhere", () => {
      expect(slugs("case snake")).toEqual(["case-converter"])
      expect(searchTools("case lbs")).toEqual([])
   })

   it("ranks a hit in the name above a hit in the tagline", () => {
      // "volume" is the volume converter's name, and only a keyword-free
      // tagline word anywhere else — the name has to win.
      expect(top("volume")).toBe("volume-converter")
   })

   it("does not find a word buried inside another word outside the name", () => {
      // "centimetres" is a height converter keyword with "time" inside it.
      expect(slugs("time")).not.toContain("height-converter")
   })

   it("finds a name with its spaces moved", () => {
      expect(top("base 64")).toBe("base64-encoder")
      expect(top("wordcounter")).toBe("word-counter")
   })

   it("keeps registry order between equally good matches", () => {
      const converters = TOOLS.filter((tool) => tool.slug.endsWith("-converter")).map((tool) => tool.slug)

      expect(slugs("converter")).toEqual(converters)
   })

   /// The guarantee that matters most: whatever a tool is called, typing
   /// that name puts it first. A keyword on another tool must never be
   /// able to outrank the tool's own name.
   it("puts every tool first for its own name", () => {
      for (const tool of TOOLS) {
         expect(top(COPY.tools[tool.key].name), tool.slug).toBe(tool.slug)
      }
   })
})
