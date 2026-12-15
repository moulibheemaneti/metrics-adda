<template>
   <svg
      aria-hidden="true"
      class="search-icon"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
   >
      <circle cx="8.5" cy="8.5" r="5.75" />
      <path d="m13 13 4.25 4.25" />
   </svg>
</template>

<script lang="ts" setup>
/// The magnifier on the header's search button and inside the search
/// dialog. An SVG for the same reason as `NavChevron`: the glyph in most
/// fonts sits off-centre in its box and renders as an emoji on some
/// platforms.
</script>

<style scoped lang="scss">
@use "../assets/scss/abstracts" as *;

.search-icon {
   inline-size: px-to-rem(20);
   block-size: px-to-rem(20);
   flex-shrink: 0;
}
</style>
