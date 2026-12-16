<template>
   <section
      v-show="!ready || hasTools"
      class="your-tools"
      :class="{ 'your-tools--live': ready }"
      :aria-labelledby="headingId"
   >
      <div class="your-tools__head">
         <h2 :id="headingId" class="section-heading">
            {{ COPY.yourTools.heading }}
         </h2>
         <button v-if="row.recent.length > 0" class="your-tools__clear" type="button" @click="clearRecent">
            {{ COPY.yourTools.clearRecent }}
         </button>
      </div>
      <p class="your-tools__lede">
         {{ COPY.yourTools.lede }}
      </p>

      <ul class="your-tools__list">
         <li v-for="tool in row.starred" :key="`starred-${tool.slug}`">
            <NuxtLink class="your-tools__chip" :to="tool.path">
               <svg aria-hidden="true" class="your-tools__icon your-tools__icon--starred" viewBox="0 0 20 20">
                  <path d="M10 2.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L2.2 7.9l5.4-.8L10 2.2z" />
               </svg>
               {{ COPY.tools[tool.key].name }}
               <span class="visually-hidden">({{ COPY.yourTools.starred }})</span>
            </NuxtLink>
         </li>
         <li v-for="tool in row.recent" :key="`recent-${tool.slug}`">
            <NuxtLink class="your-tools__chip" :to="tool.path">
               <svg
                  aria-hidden="true"
                  class="your-tools__icon"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
               >
                  <circle cx="10" cy="10" r="7.25" />
                  <path d="M10 6v4l2.75 1.75" />
               </svg>
               {{ COPY.tools[tool.key].name }}
               <span class="visually-hidden">({{ COPY.yourTools.recent }})</span>
            </NuxtLink>
         </li>
      </ul>
   </section>
</template>

<script lang="ts" setup>
/// The home page's "Your tools": starred tools, then the last few opened,
/// as one row of chips.
///
/// The lists live in localStorage, which the server never sees, so this
/// can only fill in after hydration — and a section that appears above the
/// categories after the page has painted would push all of them down,
/// which is layout shift and exactly what the Lighthouse CLS gate fails
/// builds over. Three things stop that:
///
/// - A head script in `nuxt.config.ts` marks <html> with
///   `data-your-tools` before first paint when either list is stored.
///   Only then is the section displayed before hydration, so a visitor
///   with nothing stored never gets a box that appears and vanishes.
/// - The heading and lede are in the server's HTML, so they take their
///   space before any script runs.
/// - The chips are a single row that scrolls sideways rather than wrapping,
///   so the space the list needs is one chip's height whatever the number
///   of tools or the width of the screen. The list reserves exactly that
///   while it waits for the stored lists to load.
///
/// After hydration `ready` takes over from the attribute, which is what
/// lets the section appear the moment a first star is pressed, and go
/// away again when the last one is removed.

const { ready, row, clearRecent } = useYourTools()

const headingId = `${useId()}-heading`
const hasTools = computed(() => row.value.starred.length + row.value.recent.length > 0)
</script>

<style scoped lang="scss">
@use "../assets/scss/abstracts" as *;

/// The chip's fixed height, shared with the empty list's reservation so
/// the two cannot disagree by a pixel.
$chip-height: px-to-rem(38);

.your-tools {
   display: none;
   flex-direction: column;
   gap: var(--space-2xs);

   :root[data-your-tools] &,
   &--live {
      display: flex;
   }

   &__head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: var(--space-sm);
   }

   /// Arrives with hydration, so it must not make the head any taller than
   /// the heading alone: the negative margin takes its padding back out of
   /// the row's height, leaving the hover background where it was.
   &__clear {
      margin-block: calc(-1 * var(--space-3xs));
      padding: var(--space-3xs) var(--space-2xs);
      border-radius: var(--radius-sm);
      color: var(--muted);
      font-size: px-to-rem(14);
      cursor: pointer;

      &:hover {
         background-color: var(--surface-sunken);
         color: var(--ink);
      }

      &:focus-visible {
         outline: 2px solid var(--accent);
         outline-offset: 2px;
      }
   }

   &__lede {
      color: var(--muted);
      font-size: px-to-rem(14);
   }

   /// One row, scrolling sideways when it runs out of room. The padding and
   /// matching negative margin give the focus ring and the chips' shadows
   /// room inside the scroll box, which clips anything outside its padding.
   ///
   /// The reservation counts that padding too: boxes are border-box, so a
   /// bare `$chip-height` left the empty list 8px shorter than a full one.
   ///
   /// What it cannot reserve is a horizontal scrollbar on a desktop that
   /// draws one in the layout (Windows, mostly), once there are more chips
   /// than fit. That is a thin bar, on a row only returning visitors have,
   /// once per load of the home page — well inside the CLS budget, and
   /// cheaper than hiding the only visible sign that the row scrolls.
   &__list {
      display: flex;
      gap: var(--space-2xs);
      min-block-size: calc(#{$chip-height} + 2 * var(--space-3xs));
      margin: calc(-1 * var(--space-3xs));
      padding: var(--space-3xs);
      overflow-x: auto;
      overscroll-behavior-x: contain;
      scrollbar-width: thin;
      list-style: none;
   }

   &__chip {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2xs);
      block-size: $chip-height;
      padding-inline: var(--space-sm);
      border: 1px solid var(--line);
      border-radius: var(--radius-pill);
      background-color: var(--surface);
      box-shadow: var(--shadow-sm);
      color: var(--ink);
      font-size: px-to-rem(15);
      font-weight: var(--weight-label);
      white-space: nowrap;
      transition:
         border-color var(--duration) var(--ease),
         color var(--duration) var(--ease);

      &:hover {
         border-color: var(--accent);
         color: var(--accent-strong);
      }

      &:focus-visible {
         outline: 2px solid var(--accent);
         outline-offset: 2px;
      }
   }

   &__icon {
      inline-size: px-to-rem(16);
      block-size: px-to-rem(16);
      flex-shrink: 0;
      color: var(--muted);

      &--starred {
         color: var(--accent);
         fill: currentcolor;
      }
   }
}
</style>
