import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { mountSuspended } from "@nuxt/test-utils/runtime"
import type { VueWrapper } from "@vue/test-utils"
import ToolStar from "../../app/components/ToolStar.vue"
import YourTools from "../../app/components/YourTools.vue"
import { TOOLS, type ToolEntry } from "../../app/utils/tools"

/// Stars and the home page's "Your tools" row share one copy of the lists
/// in `useState`, loaded from localStorage after hydration. These tests
/// load it by hand with `sync()`, as the client plugin would, and reset
/// both the storage and the state between tests so none leaks into the next.

function tool(slug: string): ToolEntry {
   const entry = TOOLS.find((candidate) => candidate.slug === slug)

   if (entry === undefined) throw new Error(`No tool ${slug}`)

   return entry
}

const weight = tool("weight-converter")
const height = tool("height-converter")
const temperature = tool("temperature-converter")

const reset = (): void => {
   localStorage.removeItem("ma-starred")
   localStorage.removeItem("ma-recent")
   useYourTools().sync()
}

beforeEach(reset)
afterEach(reset)

describe("ToolStar", () => {
   it("is a toggle named after its tool", async() => {
      const star = await mountSuspended(ToolStar, { props: { tool: weight } })
      const button = star.get("button")

      expect(button.attributes("aria-pressed")).toBe("false")
      expect(button.attributes("aria-label")).toBe(`Star ${COPY.tools[weight.key].name}`)
   })

   it("stars and unstars, writing the stored list each time", async() => {
      const star = await mountSuspended(ToolStar, { props: { tool: weight } })
      const button = star.get("button")

      await button.trigger("click")

      expect(button.attributes("aria-pressed")).toBe("true")
      expect(localStorage.getItem("ma-starred")).toBe(weight.slug)

      await button.trigger("click")

      // Removed rather than left as "", so "nothing starred" is the same
      // state a first-time visitor is in — the one the head script tests.
      expect(button.attributes("aria-pressed")).toBe("false")
      expect(localStorage.getItem("ma-starred")).toBeNull()
   })

   it("keeps its name when pressed, so it reads as one control", async() => {
      const star = await mountSuspended(ToolStar, { props: { tool: weight } })
      const button = star.get("button")
      const before = button.attributes("aria-label")

      await button.trigger("click")

      expect(button.attributes("aria-label")).toBe(before)
      expect(button.attributes("title")).toBe(COPY.yourTools.unstarTitle)
   })

   it("shows a stored star once the lists have loaded", async() => {
      localStorage.setItem("ma-starred", `${height.slug},${weight.slug}`)
      useYourTools().sync()

      const star = await mountSuspended(ToolStar, { props: { tool: weight } })

      expect(star.get("button").attributes("aria-pressed")).toBe("true")
   })

   it("adds to a star set in another tab rather than overwriting it", async() => {
      const star = await mountSuspended(ToolStar, { props: { tool: weight } })

      // Written behind the state's back, as another tab would.
      localStorage.setItem("ma-starred", height.slug)
      await star.get("button").trigger("click")

      expect(localStorage.getItem("ma-starred")).toBe(`${height.slug},${weight.slug}`)
   })

   it("stays out of sight until the lists have loaded", async() => {
      useState("your-tools-ready").value = false

      const star = await mountSuspended(ToolStar, { props: { tool: weight } })

      expect(star.get("button").classes()).toContain("tool-star--pending")
   })

   it("shows the word beside the icon on a tool page", async() => {
      const star = await mountSuspended(ToolStar, { props: { tool: weight, variant: "page" } })

      expect(star.text()).toBe(COPY.yourTools.star)
   })
})

describe("YourTools", () => {
   type Wrapper = VueWrapper

   const chips = (wrapper: Wrapper): string[] =>
      wrapper.findAll(".your-tools__chip").map((chip) => chip.attributes("href") ?? "")
   /// `v-show`'s inline style, read directly: the section's stylesheet is
   /// not loaded here, and the `display: none` is what `ready` controls.
   const shown = (wrapper: Wrapper): boolean => !(wrapper.get("section").attributes("style") ?? "").includes("display: none")

   it("hides itself when nothing is starred or recent", async() => {
      const row = await mountSuspended(YourTools)

      expect(shown(row)).toBe(false)
   })

   it("lists starred tools, then recent ones, as links", async() => {
      localStorage.setItem("ma-starred", temperature.slug)
      localStorage.setItem("ma-recent", `${weight.slug},${temperature.slug},${height.slug}`)
      useYourTools().sync()

      const row = await mountSuspended(YourTools)

      expect(shown(row)).toBe(true)
      // The starred tool once, first — not again among the recent ones.
      expect(chips(row)).toEqual([temperature.path, weight.path, height.path])
   })

   it("says which chips are starred and which are recent", async() => {
      localStorage.setItem("ma-starred", weight.slug)
      localStorage.setItem("ma-recent", height.slug)
      useYourTools().sync()

      const row = await mountSuspended(YourTools)
      const [starred, recent] = row.findAll(".your-tools__chip")

      expect(starred?.text()).toContain(`(${COPY.yourTools.starred})`)
      expect(recent?.text()).toContain(`(${COPY.yourTools.recent})`)
   })

   it("appears as soon as a first tool is starred", async() => {
      const row = await mountSuspended(YourTools)

      useYourTools().toggleStar(weight.slug)
      await nextTick()

      expect(shown(row)).toBe(true)
      expect(chips(row)).toEqual([weight.path])
   })

   it("clears the recent tools but keeps the starred ones", async() => {
      localStorage.setItem("ma-starred", weight.slug)
      localStorage.setItem("ma-recent", height.slug)
      useYourTools().sync()

      const row = await mountSuspended(YourTools)

      await row.get(".your-tools__clear").trigger("click")

      expect(chips(row)).toEqual([weight.path])
      expect(localStorage.getItem("ma-recent")).toBeNull()
      expect(localStorage.getItem("ma-starred")).toBe(weight.slug)
      // Nothing left to clear, so no button to clear it with.
      expect(row.find(".your-tools__clear").exists()).toBe(false)
   })
})

describe("recordVisit", () => {
   it("puts the tool opened last first", () => {
      const { recordVisit, recent } = useYourTools()

      recordVisit(weight.slug)
      recordVisit(height.slug)
      recordVisit(weight.slug)

      expect(recent.value).toEqual([weight.slug, height.slug])
      expect(localStorage.getItem("ma-recent")).toBe(`${weight.slug},${height.slug}`)
   })
})
