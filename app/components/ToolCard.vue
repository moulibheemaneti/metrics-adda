<template>
   <!-- The star is the link's sibling, laid over its corner, not a child of
        it: a button inside a link is invalid HTML, and in practice a press
        on the star would also follow the link. The frame lifts the two
        together on hover so they never come apart by the lift's 3px. -->
   <div class="tool-card-frame">
      <NuxtLink class="tool-card" :to="tool.path">
         <span class="tool-card__name">
            {{ copy.name }}
            <span aria-hidden="true" class="tool-card__arrow">→</span>
         </span>
         <span class="tool-card__tagline">{{ copy.tagline }}</span>
      </NuxtLink>
      <ToolStar class="tool-card-frame__star" :tool="tool" />
   </div>
</template>

<script lang="ts" setup>
import type { ToolEntry } from "~/utils/tools"

const props = defineProps<{
   tool: ToolEntry
}>()

const copy = computed(() => COPY.tools[props.tool.key])
</script>
