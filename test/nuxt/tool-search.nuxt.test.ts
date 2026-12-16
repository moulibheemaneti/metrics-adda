import { afterEach, describe, expect, it, vi } from "vitest"
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime"
import { type VueWrapper, flushPromises } from "@vue/test-utils"
import ToolSearch from "../../app/components/ToolSearch.vue"
import { TOOLS } from "../../app/utils/tools"

/// The search dialog's own logic — which tools match — is covered in
/// test/unit/tool-search.test.ts. These pin down the part the browser
/// sees: how it opens, what the combobox announces, and where Enter goes.

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }))

mockNuxtImport("navigateTo", () => navigate)

type Wrapper = VueWrapper

const mounted: Wrapper[] = []

async function mountSearch(): Promise<Wrapper> {
   // Attached, so `document.activeElement` and the global shortcut see it.
   const wrapper = await mountSuspended(ToolSearch, { attachTo: document.body })

   mounted.push(wrapper)

   return wrapper
}

const press = (key: string, init: KeyboardEventInit = {}, target: EventTarget = document): KeyboardEvent => {
   const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })

   target.dispatchEvent(event)

   return event
}

afterEach(() => {
   for (const wrapper of mounted.splice(0)) wrapper.unmount()
   navigate.mockReset()
   document.documentElement.style.overflow = ""
})

const weight = (() => {
   const entry = TOOLS.find((tool) => tool.slug === "weight-converter")

   if (entry === undefined) throw new Error("No weight converter")

   return entry
})()

describe("ToolSearch", () => {
   /// Both labels go out in the HTML; the head script's `data-platform`,
   /// set before first paint, decides in CSS which one shows. Rendering one
   /// from script instead would mismatch the server's HTML on a Mac.
   it("carries both shortcut labels, hidden from assistive technology", async() => {
      const search = await mountSearch()
      const keys = search.get(".tool-search__keys")

      expect(keys.attributes("aria-hidden")).toBe("true")
      expect(keys.get(".tool-search__key--mac").text()).toBe(COPY.search.keys.mac)
      expect(keys.get(".tool-search__key--other").text()).toBe(COPY.search.keys.other)
      // aria-keyshortcuts is what a screen reader gets, for every platform.
      expect(search.get(".tool-search__trigger").attributes("aria-keyshortcuts")).toBe("Control+K Meta+K /")
   })

   it("renders only the button until it is opened", async() => {
      const search = await mountSearch()

      expect(search.find(".tool-search__trigger").attributes("aria-haspopup")).toBe("dialog")
      expect(search.find("input").exists()).toBe(false)
   })

   it("opens from the button with the input focused and every tool listed", async() => {
      const search = await mountSearch()

      await search.get(".tool-search__trigger").trigger("click")
      await flushPromises()

      const input = search.get("input")

      expect(search.get("dialog").element.open).toBe(true)
      expect(document.activeElement).toBe(input.element)
      expect(search.findAll("[role=\"option\"]")).toHaveLength(TOOLS.length)
   })

   it("opens on Ctrl+K and ⌘K, taking the key from the browser", async() => {
      const search = await mountSearch()

      const ctrl = press("k", { ctrlKey: true })

      await flushPromises()

      expect(ctrl.defaultPrevented).toBe(true)
      expect(search.get("dialog").element.open).toBe(true)

      search.get("dialog").element.close()
      await flushPromises()

      press("K", { metaKey: true })
      await flushPromises()

      expect(search.get("dialog").element.open).toBe(true)
   })

   it("opens on / outside a text field, but leaves a typed / alone", async() => {
      const search = await mountSearch()
      const field = document.createElement("input")

      document.body.append(field)

      const typed = press("/", {}, field)

      await flushPromises()

      expect(typed.defaultPrevented).toBe(false)
      expect(search.get("dialog").element.open).toBe(false)

      press("/")
      await flushPromises()

      expect(search.get("dialog").element.open).toBe(true)
      field.remove()
   })

   it("filters as you type and highlights the best match", async() => {
      const search = await mountSearch()

      await search.get(".tool-search__trigger").trigger("click")
      await flushPromises()
      await search.get("input").setValue("lbs")

      const [best] = search.findAll("[role=\"option\"]")

      expect(best?.text()).toContain(COPY.tools[weight.key].name)
      expect(best?.attributes("aria-selected")).toBe("true")
      expect(search.get("input").attributes("aria-activedescendant")).toBe(best?.attributes("id"))
   })

   it("moves the highlight with the arrow keys, wrapping at the ends", async() => {
      const search = await mountSearch()

      await search.get(".tool-search__trigger").trigger("click")
      await flushPromises()

      const input = search.get("input")

      await input.trigger("keydown", { key: "ArrowUp" })

      const options = search.findAll("[role=\"option\"]")

      expect(options.at(-1)?.attributes("aria-selected")).toBe("true")
      expect(input.attributes("aria-activedescendant")).toBe(options.at(-1)?.attributes("id"))

      await input.trigger("keydown", { key: "ArrowDown" })

      expect(options[0]?.attributes("aria-selected")).toBe("true")
   })

   it("goes to the highlighted tool on Enter and closes", async() => {
      const search = await mountSearch()

      await search.get(".tool-search__trigger").trigger("click")
      await flushPromises()
      await search.get("input").setValue("kg to lb")
      await search.get("input").trigger("keydown", { key: "Enter" })
      await flushPromises()

      expect(navigate).toHaveBeenCalledWith(weight.path)
      expect(search.get("dialog").element.open).toBe(false)
   })

   it("ignores Enter while an input method is composing", async() => {
      const search = await mountSearch()

      await search.get(".tool-search__trigger").trigger("click")
      await flushPromises()
      await search.get("input").trigger("keydown", { key: "Enter", isComposing: true })

      expect(navigate).not.toHaveBeenCalled()
   })

   it("announces the count and offers the contact page when nothing matches", async() => {
      const search = await mountSearch()

      await search.get(".tool-search__trigger").trigger("click")
      await flushPromises()
      await search.get("input").setValue("zzzz")

      expect(search.findAll("[role=\"option\"]")).toHaveLength(0)
      // Still there, empty: the input's aria-controls points at it.
      expect(search.find("[role=\"listbox\"]").exists()).toBe(true)
      expect(search.get("input").attributes("aria-activedescendant")).toBeUndefined()
      expect(search.get("[role=\"status\"]").text()).toBe(COPY.search.status.none)
      expect(search.get(".tool-search__ask").attributes("href")).toBe(COPY.search.ask.to)
   })

   it("unlocks the page scroll when it closes", async() => {
      const search = await mountSearch()

      await search.get(".tool-search__trigger").trigger("click")
      await flushPromises()

      expect(document.documentElement.style.overflow).toBe("hidden")

      await search.get(".tool-search__close").trigger("click")
      await flushPromises()

      expect(document.documentElement.style.overflow).toBe("")
      expect(search.find("input").exists()).toBe(false)
   })
})
