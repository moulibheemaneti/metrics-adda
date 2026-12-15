<template>
   <button
      class="tool-star"
      :class="[`tool-star--${variant}`, { 'tool-star--pending': !ready }]"
      type="button"
      :aria-pressed="pressed"
      :aria-label="label"
      :title="pressed ? COPY.yourTools.unstarTitle : COPY.yourTools.starTitle"
      @click="toggleStar(tool.slug)"
   >
      <svg
         aria-hidden="true"
         class="tool-star__icon"
         viewBox="0 0 20 20"
         stroke="currentColor"
         stroke-width="1.5"
         stroke-linejoin="round"
      >
         <path d="M10 2.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L2.2 7.9l5.4-.8L10 2.2z" />
      </svg>
      <span v-if="variant === 'page'" class="tool-star__text">{{ COPY.yourTools.star }}</span>
   </button>
</template>

<script lang="ts" setup>
/// The star that puts a tool in "Your tools" on the home page.
///
/// A toggle button: the accessible name stays "Star <tool>" and
/// `aria-pressed` says whether it is on, which is how a screen reader
/// expects a toggle to work. Changing the name to "Unstar" instead would
/// read as a different control each time it was pressed.
///
/// Indigo when on, not gold. Gold is amber, and amber is one of the three
/// colours the password meter and the decibel meter use to mean something
/// — a decorative one here would blur what they say.
///
/// Hidden until the stored stars have loaded (`ready`), so a starred tool
/// never shows empty first and then fills. `visibility` rather than
/// `v-if`, so the button keeps its space and nothing moves when it
/// appears.

import type { ToolEntry } from "~/utils/tools"

const props = withDefaults(defineProps<{
   tool: ToolEntry
   /// `card` is the bare icon in a tool card's corner; `page` sits beside a
   /// tool page's heading, with a word next to it.
   variant?: "card" | "page"
}>(), {
   variant: "card",
})

const { ready, isStarred, toggleStar } = useYourTools()

const pressed = computed(() => isStarred(props.tool.slug))
const label = computed(() => COPY.yourTools.starTool.replace("{name}", COPY.tools[props.tool.key].name))
</script>

<style scoped lang="scss">
@use "../assets/scss/abstracts" as *;

.tool-star {
   display: inline-flex;
   align-items: center;
   justify-content: center;
   gap: var(--space-3xs);
   border-radius: var(--radius-sm);
   color: var(--muted);
   cursor: pointer;
   transition:
      color var(--duration) var(--ease),
      background-color var(--duration) var(--ease),
      opacity var(--duration) var(--ease);

   &:hover {
      background-color: var(--surface-sunken);
      color: var(--ink);
   }

   &:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
   }

   &[aria-pressed="true"] {
      color: var(--accent);
   }

   &--pending {
      visibility: hidden;
      opacity: 0;
   }

   /// 32px: the card corner has room for no more, and it clears the 24px
   /// minimum target size with the gap around it.
   &--card {
      inline-size: px-to-rem(32);
      block-size: px-to-rem(32);
   }

   /// A bordered button with a word in it, like the page's other controls,
   /// at the full 44px touch height.
   &--page {
      min-block-size: px-to-rem(44);
      padding: var(--space-2xs) var(--space-sm);
      border: 1px solid var(--line-strong);
      background-color: var(--surface);
      color: var(--ink-soft);
      font-weight: var(--weight-label);

      &[aria-pressed="true"] {
         border-color: var(--accent);
         background-color: var(--accent-soft);
         color: var(--accent-strong);
      }
   }

   &__icon {
      inline-size: px-to-rem(20);
      block-size: px-to-rem(20);
      fill: none;
      transition: fill var(--duration) var(--ease);

      .tool-star[aria-pressed="true"] & {
         fill: currentcolor;
      }
   }
}
</style>
