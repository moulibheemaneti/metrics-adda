<template>
   <footer class="site-footer">
      <!-- First, on a row of its own above the copyright line.

           The button appears only once the browser offers an install,
           seconds after load, and arriving here it would push the copyright
           line and the links down in front of the reader. So the row is held
           open from first paint wherever an offer can come at all, which the
           head script in `nuxt.config.ts` marks as `data-can-install`. Safari
           and Firefox never get one, and there the row is not drawn, so they
           see no gap. -->
      <div class="site-footer__install">
         <InstallButton />
      </div>
      <p class="site-footer__line">
         © {{ year }} {{ COPY.site.name }}. {{ COPY.footer.rights }}
      </p>
      <nav class="site-footer__links" :aria-label="COPY.footer.navLabel">
         <NuxtLink to="/about">
            {{ COPY.footer.about }}
         </NuxtLink>
         <!-- A route rather than the `mailto:` this used to be. Google's
              pre-review checklist asks for a reachable "Contact us" page,
              and a bare `mailto:` is a dead end for anyone reading without
              a mail client configured. The address itself still lives one
              click away, on the page. -->
         <NuxtLink to="/contact">
            {{ COPY.footer.contact }}
         </NuxtLink>
         <NuxtLink to="/privacy-policy">
            {{ COPY.footer.privacy }}
         </NuxtLink>
      </nav>
   </footer>
</template>

<script lang="ts" setup>
// Rendered on the server first, so this is the deploy's year on a cached
// page — close enough for a copyright line, and it avoids a hydration
// mismatch from computing it twice.
const year = new Date().getFullYear()
</script>

<style scoped lang="scss">
@use "../assets/scss/abstracts" as *;

/// The install button's height: the `.button` class's `min-block-size`, its
/// 44px touch target, in `components/_button.scss`. Keep the two in step,
/// or the copyright line moves when the button arrives.
$install-height: px-to-rem(44);

.site-footer {
   display: flex;
   flex-wrap: wrap;
   align-items: center;
   justify-content: space-between;
   gap: 0.75rem;
   padding: 1.5rem 1.25rem;
   border-block-start: 1px solid var(--line);
   color: var(--muted);
   font-size: 0.9rem;

   &__links {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-sm);

      a {
         color: var(--accent);
      }
   }

   /// A row of its own, at the install button's height, held open before
   /// the button arrives so that nothing moves when it does — the CLS
   /// budget the build fails over counts the copyright line moving down.
   ///
   /// Where a browser could offer an install but never does — an app that
   /// is already installed, opened in a tab — the row stays empty, and
   /// reads as a little more space above the copyright line. `:has` is the
   /// backstop the other way: should the button ever render without the
   /// flag, it is shown rather than hidden.
   &__install {
      display: none;
      flex-basis: 100%;
      min-block-size: $install-height;

      :root[data-can-install] &,
      &:has(.install-button) {
         display: block;
      }
   }
}
</style>
