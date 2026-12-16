/// Loads the starred and recent tools once the page has hydrated, and keeps
/// them in step with other tabs.
///
/// A plugin rather than an `onMounted` in each star: there are twenty-odd
/// of those on the home page, all reading the same two keys, and one read
/// for the app is enough. `onNuxtReady` rather than plugin setup because
/// the lists have to wait for hydration — see `composables/useYourTools.ts`
/// for why reading them earlier would mismatch the server's HTML.
///
/// The `storage` event fires only in the *other* tabs of the same site, so
/// starring a tool in one tab updates the home page open in another, with
/// nothing to do for the tab that made the change.
export default defineNuxtPlugin(() => {
   const { sync } = useYourTools()

   onNuxtReady(sync)

   window.addEventListener("storage", (event) => {
      // `null` is `localStorage.clear()` — everything may have changed.
      if (event.key === null || event.key === STARRED_STORAGE_KEY || event.key === RECENT_STORAGE_KEY) sync()
   })
})
