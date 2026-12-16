<template>
   <div class="tool-search">
      <button
         class="tool-search__trigger"
         type="button"
         :aria-label="COPY.search.open"
         :title="COPY.search.title"
         aria-haspopup="dialog"
         aria-keyshortcuts="Control+K Meta+K /"
         @click="open"
      >
         <SearchIcon />
         <!-- Both labels are in the server's HTML, and the `data-platform`
              that the head script in `nuxt.config.ts` sets before first
              paint picks one. Deciding in script after hydration would
              render one label on the server and swap it on a Mac, which is
              a hydration mismatch and a button that changes width in view.
              Hidden from assistive technology: aria-keyshortcuts already
              says it, for every platform. -->
         <span class="tool-search__keys" aria-hidden="true">
            <kbd class="tool-search__key tool-search__key--mac">{{ COPY.search.keys.mac }}</kbd>
            <kbd class="tool-search__key tool-search__key--other">{{ COPY.search.keys.other }}</kbd>
         </span>
      </button>

      <dialog
         ref="dialog"
         class="tool-search__dialog"
         :aria-label="COPY.search.label"
         @click="closeOnScrim"
         @close="onClose"
      >
         <!-- Mounted only while open. Closed, the list would be every tool's
              name and tagline over again in each page's HTML, inside an
              element nobody can see — weight with nothing to show for it. -->
         <div v-if="isOpen" class="tool-search__panel">
            <div class="tool-search__bar">
               <SearchIcon class="tool-search__icon" />
               <!-- type="text" rather than "search": Chrome's search input
                    spends the first Escape clearing itself, so it would
                    take two presses to close the dialog — and the clear
                    button it draws duplicates the close button beside it. -->
               <input
                  ref="input"
                  v-model="query"
                  class="tool-search__input"
                  type="text"
                  inputmode="search"
                  role="combobox"
                  autocomplete="off"
                  autocapitalize="off"
                  spellcheck="false"
                  enterkeyhint="go"
                  aria-autocomplete="list"
                  aria-expanded="true"
                  :aria-label="COPY.search.label"
                  :aria-controls="listId"
                  :aria-activedescendant="activeId"
                  :placeholder="placeholder"
                  @keydown="onKeydown"
               />
               <button class="tool-search__close" type="button" :aria-label="COPY.search.close" @click="close">
                  <span aria-hidden="true">✕</span>
               </button>
            </div>

            <!-- Always rendered, empty or not: the input's aria-controls
                 points here, and a reference to a missing id is an
                 accessibility error in its own right. -->
            <ul
               :id="listId"
               ref="list"
               class="tool-search__results"
               role="listbox"
               :aria-label="COPY.search.results"
            >
               <!-- Options rather than links. A listbox option cannot hold a
                    link, and this list is never what a crawler or a new tab
                    needs: every tool is already a real link in the header
                    nav. Choosing one navigates from script instead. -->
               <li
                  v-for="(tool, index) in results"
                  :id="optionId(index)"
                  :key="tool.slug"
                  class="tool-search__option"
                  :class="{ 'tool-search__option--active': index === active }"
                  role="option"
                  :aria-selected="index === active"
                  @click="go(tool)"
                  @pointermove="active = index"
               >
                  <span class="tool-search__name">{{ COPY.tools[tool.key].name }}</span>
                  <span class="tool-search__tagline">{{ COPY.tools[tool.key].tagline }}</span>
                  <span class="tool-search__group">{{ COPY.nav.groups[tool.group] }}</span>
               </li>
            </ul>

            <p v-if="results.length === 0" class="tool-search__empty">
               {{ emptyMessage }}
               {{ COPY.search.ask.before }}<NuxtLink class="tool-search__ask" :to="COPY.search.ask.to" @click="close">{{ COPY.search.ask.label }}</NuxtLink>.
            </p>

            <p class="visually-hidden" role="status">
               {{ status }}
            </p>

            <!-- The keys, for whoever has a keyboard. Hidden from assistive
                 technology, which announces a combobox's keys itself. -->
            <p class="tool-search__hint" aria-hidden="true">
               <span><kbd>↑</kbd> <kbd>↓</kbd> {{ COPY.search.hint.move }}</span>
               <span><kbd>Enter</kbd> {{ COPY.search.hint.open }}</span>
               <span><kbd>Esc</kbd> {{ COPY.search.hint.close }}</span>
            </p>
         </div>
      </dialog>
   </div>
</template>

<script lang="ts" setup>
/// The header's tool search: a button, and a dialog that finds a tool by
/// name, tagline or keyword as you type.
///
/// An accelerator on top of the nav, not a replacement for it. The nav is
/// what a crawler follows and what a newcomer browses; this is for the
/// visitor who already knows they want "lbs to kg" and would rather type
/// it than find which dropdown holds it. That is why it opens from the
/// keyboard as well — Ctrl+K or ⌘K anywhere, and "/" whenever the focus
/// isn't in something you can type into.
///
/// Built on <dialog>, like the phone menu, so the focus trap, Escape, the
/// inert page behind and focus returning to the button afterwards are the
/// browser's rather than code here. Inside it is the ARIA combobox
/// pattern: focus never leaves the input, and the arrow keys move a
/// highlight through the options, announced via aria-activedescendant.

import type { ToolEntry } from "~/utils/tools"

const route = useRoute()
const uid = useId()
const dialog = useTemplateRef<HTMLDialogElement>("dialog")
const input = useTemplateRef<HTMLInputElement>("input")

const isOpen = ref(false)
const query = ref("")
/// The highlighted option. Always the first after the query changes, so
/// Enter on a freshly typed query opens the best match.
const active = ref(0)

const results = computed(() => searchTools(query.value))

const listId = `${uid}-results`
const optionId = (index: number): string => `${uid}-option-${index}`
const activeId = computed(() => (results.value.length > 0 ? optionId(active.value) : undefined))

const placeholder = COPY.search.placeholder.replace("{count}", String(TOOLS.length))
const emptyMessage = computed(() => COPY.search.empty.replace("{query}", query.value.trim()))

const status = computed(() => {
   const count = results.value.length

   if (count === 0) return COPY.search.status.none
   if (count === 1) return COPY.search.status.one

   return COPY.search.status.many.replace("{count}", String(count))
})

watch(query, () => {
   active.value = 0
})

// The highlight can move past the bottom of the scrolled list, by keyboard
// or as the list shrinks under it; "nearest" scrolls only when it has to.
watch(activeId, async(id) => {
   if (id === undefined) return

   await nextTick()
   document.getElementById(id)?.scrollIntoView({ block: "nearest" })
})

async function open() {
   if (isOpen.value) {
      input.value?.focus()

      return
   }

   query.value = ""
   active.value = 0
   isOpen.value = true

   // The panel mounts on the next render; the dialog can only focus an
   // input that exists.
   await nextTick()
   dialog.value?.showModal()
   input.value?.focus()
   // Same reason as the phone menu: some browsers leave the page behind a
   // modal dialog scrollable, which drags its backdrop around with it.
   document.documentElement.style.overflow = "hidden"
}

function close() {
   dialog.value?.close()
}

function onClose() {
   isOpen.value = false
   document.documentElement.style.overflow = ""
}

/** Clicks land on the dialog itself only outside the panel — the scrim. */
function closeOnScrim(event: MouseEvent) {
   if (event.target === dialog.value) close()
}

function go(tool: ToolEntry) {
   close()

   if (route.path !== tool.path) void navigateTo(tool.path)
}

function move(step: number) {
   const count = results.value.length

   if (count === 0) return

   // Wraps at both ends, so the last tool is one press of ↑ away.
   active.value = (active.value + step + count) % count
}

function onKeydown(event: KeyboardEvent) {
   // An IME's Enter confirms a character; it is not a choice of tool.
   if (event.isComposing) return

   if (event.key === "ArrowDown") {
      event.preventDefault()
      move(1)
   }
   else if (event.key === "ArrowUp") {
      event.preventDefault()
      move(-1)
   }
   else if (event.key === "Enter") {
      const tool = results.value[active.value]

      if (tool === undefined) return

      event.preventDefault()
      go(tool)
   }
}

/// Inputs that take typed text. A "/" typed into one of these is a slash,
/// not a request to search; a checkbox or a button with focus has no use
/// for one, so the shortcut still works there.
const TEXT_ENTRY = "textarea, select, input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=reset], [type=range], [type=color], [type=file])"

function takesText(target: EventTarget | null): boolean {
   return target instanceof HTMLElement && (target.isContentEditable || target.matches(TEXT_ENTRY))
}

function onShortcut(event: KeyboardEvent) {
   if (event.defaultPrevented || event.isComposing || event.altKey) return

   const commandK = (event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === "k"
   const slash = event.key === "/" && !event.ctrlKey && !event.metaKey && !takesText(event.target)

   if (!commandK && !slash) return

   // Ctrl+K belongs to the browser's own search bar otherwise; taking it is
   // the convention every site with this shortcut follows.
   event.preventDefault()
   void open()
}

onMounted(() => document.addEventListener("keydown", onShortcut))

onBeforeUnmount(() => {
   document.removeEventListener("keydown", onShortcut)
   onClose()
})

// Choosing a tool closes the dialog already; this covers the back button
// and every other way the route can change under an open dialog.
watch(() => route.path, close)
</script>

<style scoped lang="scss">
@use "../assets/scss/abstracts" as *;

.tool-search {
   /// Same footprint as the phone menu's button beside it, so the two read
   /// as one row of header controls. From `$compact` in `layouts/default.vue`
   /// (a literal here, as `ToolGroupSection.vue` writes it) the menu button
   /// is gone and the theme control's 32px is the row's height; a 40px
   /// button would add 8px to the sticky header, which is measured into
   /// the scroll offsets in `ToolGroupSection.vue`.
   &__trigger {
      display: grid;
      place-items: center;
      inline-size: px-to-rem(40);
      block-size: px-to-rem(40);
      border-radius: var(--radius-sm);
      color: var(--ink-soft);
      cursor: pointer;

      @media (width >= 55rem) {
         block-size: px-to-rem(32);
      }

      /// With a mouse there is usually a keyboard, so the button shows its
      /// shortcut and grows to fit it. Only from `$compact`: below it the
      /// button shares a phone's row with the brand and the hamburger, and
      /// there is no room. `$single-row` in `layouts/default.vue` is measured
      /// with this badge in, at its wider "Ctrl K".
      @media (width >= 55rem) and (pointer: fine) {
         display: inline-flex;
         gap: var(--space-2xs);
         align-items: center;
         inline-size: auto;
         padding-inline: var(--space-2xs) var(--space-3xs);
      }

      &:hover {
         background-color: var(--surface-sunken);
         color: var(--ink);
      }

      &:focus-visible {
         outline: 2px solid var(--accent);
         outline-offset: 2px;
      }
   }

   &__keys {
      display: none;

      @media (width >= 55rem) and (pointer: fine) {
         display: inline-flex;
      }
   }

   /// The same key style as the hint row inside the dialog.
   &__key {
      padding: 0 var(--space-3xs);
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-sm);
      background-color: var(--surface-raised);
      color: var(--muted);
      font-family: inherit;
      font-size: px-to-rem(12);
      line-height: 1.5;
      white-space: nowrap;

      &--mac {
         display: none;
      }

      :root[data-platform="mac"] &--mac {
         display: inline;
      }

      :root[data-platform="mac"] &--other {
         display: none;
      }
   }

   /// The dialog covers the viewport and the panel inside it is the box you
   /// see, so a click anywhere outside the panel is a click on the dialog —
   /// which is what `closeOnScrim` tests for. The padding is what keeps the
   /// panel off the screen's edges on a phone.
   &__dialog {
      max-inline-size: none;
      max-block-size: none;
      inline-size: 100%;
      block-size: 100%;
      padding: var(--space-sm) var(--page-gutter);
      border: 0;
      background: none;

      &::backdrop {
         background-color: rgb(11 16 32 / 48%);
         backdrop-filter: blur(2px);
      }
   }

   /// Held near the top rather than centred: the list grows and shrinks as
   /// you type, and a centred box would move the input up and down with it.
   &__panel {
      display: flex;
      flex-direction: column;
      margin-inline: auto;
      margin-block-start: min(12vh, #{px-to-rem(96)});
      inline-size: min(#{px-to-rem(640)}, 100%);
      max-block-size: calc(100% - min(12vh, #{px-to-rem(96)}));
      border: 1px solid var(--line);
      border-radius: var(--radius-lg);
      background-color: var(--surface);
      box-shadow: var(--shadow-lg);
      overflow: hidden;

      @media (width < 40rem) {
         margin-block-start: 0;
         max-block-size: 100%;
      }
   }

   &__bar {
      display: flex;
      align-items: center;
      gap: var(--space-2xs);
      padding: var(--space-2xs) var(--space-2xs) var(--space-2xs) var(--space-sm);
      border-block-end: 1px solid var(--line);
   }

   &__icon {
      color: var(--muted);
   }

   /// The input never shows a focus ring of its own: focus cannot leave it
   /// while the dialog is open, so a ring would say nothing — the caret
   /// and the highlighted option are where the reader's attention is.
   &__input {
      flex: 1;
      min-inline-size: 0;
      padding-block: var(--space-2xs);
      border: 0;
      background: none;
      color: var(--ink);
      // 16px or more, or iOS zooms the page in when the field takes focus.
      font-size: px-to-rem(17);

      &::placeholder {
         color: var(--muted);
      }

      &:focus {
         outline: none;
      }
   }

   &__close {
      display: grid;
      place-items: center;
      inline-size: px-to-rem(36);
      block-size: px-to-rem(36);
      border-radius: var(--radius-sm);
      color: var(--muted);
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

   &__results {
      display: flex;
      flex-direction: column;
      gap: px-to-rem(2);
      padding: var(--space-3xs);
      overflow-y: auto;
      overscroll-behavior: contain;
      list-style: none;

      &:empty {
         display: none;
      }
   }

   /// Name over tagline, with the category at the end of the row — the
   /// category is what tells "Case Converter" and "Weight Converter" apart
   /// at a glance when a query matches both.
   &__option {
      display: grid;
      grid-template-areas:
         "name    group"
         "tagline group";
      grid-template-columns: 1fr auto;
      gap: 0 var(--space-sm);
      padding: var(--space-2xs) var(--space-xs);
      border-radius: var(--radius-sm);
      cursor: pointer;

      &--active {
         background-color: var(--accent-soft);
      }
   }

   &__name {
      grid-area: name;
      color: var(--ink);
      font-weight: var(--weight-label);

      .tool-search__option--active & {
         color: var(--accent-strong);
      }
   }

   &__tagline {
      grid-area: tagline;
      color: var(--muted);
      font-size: px-to-rem(14);
   }

   &__group {
      grid-area: group;
      align-self: center;
      color: var(--muted);
      font-size: px-to-rem(13);
   }

   &__empty {
      padding: var(--space-md) var(--space-sm);
      color: var(--ink-soft);
   }

   &__ask {
      color: var(--accent);
      text-decoration: underline;

      &:focus-visible {
         outline: 2px solid var(--accent);
         outline-offset: 2px;
         border-radius: var(--radius-sm);
      }
   }

   /// Keyboard help, for pointers fine enough that a keyboard is likely.
   /// A phone has no arrow keys to explain.
   &__hint {
      display: none;
      gap: var(--space-sm);
      padding: var(--space-2xs) var(--space-sm);
      border-block-start: 1px solid var(--line);
      color: var(--muted);
      font-size: px-to-rem(13);

      @media (pointer: fine) {
         display: flex;
      }

      kbd {
         padding: 0 var(--space-3xs);
         border: 1px solid var(--line-strong);
         border-radius: var(--radius-sm);
         background-color: var(--surface-raised);
         font-family: inherit;
         font-size: px-to-rem(12);
      }
   }
}
</style>
