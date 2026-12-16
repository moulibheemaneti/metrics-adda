import { afterEach, describe, expect, it } from "vitest"
import { mountSuspended } from "@nuxt/test-utils/runtime"
import SiteFooter from "../../app/components/SiteFooter.vue"
import { useInstallPrompt } from "../../app/composables/useInstallPrompt"

/// Smoke test for the app shell, run inside the real Nuxt environment so
/// auto-imports (`COPY`, `SITE_EMAIL`) resolve exactly as they do at
/// runtime — a broken auto-import fails here rather than in production.

describe("SiteFooter", () => {
   /// AdSense approval depends on the policy, the about page and the
   /// contact page being reachable from every page, and the footer is the
   /// only thing on every page that links them. Google's pre-review
   /// checklist asks for all three by name, so losing a link here is an
   /// approval risk rather than a cosmetic regression.
   it.each([
      ["/about"],
      ["/contact"],
      ["/privacy-policy"],
   ])("links %s", async(href) => {
      const footer = await mountSuspended(SiteFooter)

      expect(footer.find(`a[href="${href}"]`).exists()).toBe(true)
   })

   it("renders the current year in the copyright line", async() => {
      const footer = await mountSuspended(SiteFooter)

      expect(footer.text()).toContain(String(new Date().getFullYear()))
   })

   describe("install row", () => {
      afterEach(() => {
         useInstallPrompt().canInstall.value = false
      })

      /// Above the copyright line, as its own row. The space it holds open
      /// before the button arrives is CSS keyed to the head script's
      /// `data-can-install`, and is measured in a browser; what a test can
      /// pin is the order, which is what keeps the button from landing
      /// below the line it is meant to sit above.
      it("comes before the copyright line", async() => {
         const footer = await mountSuspended(SiteFooter)
         const [first, second] = footer.get("footer").element.children

         expect(first?.classList.contains("site-footer__install")).toBe(true)
         expect(second?.classList.contains("site-footer__line")).toBe(true)
      })

      it("is empty until the browser offers an install", async() => {
         const footer = await mountSuspended(SiteFooter)

         expect(footer.find(".install-button").exists()).toBe(false)
      })

      it("holds the install button once the browser offers one", async() => {
         useInstallPrompt().canInstall.value = true

         const footer = await mountSuspended(SiteFooter)

         expect(footer.find(".site-footer__install .install-button").exists()).toBe(true)
      })
   })
})
