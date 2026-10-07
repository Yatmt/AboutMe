/**
 * Re-assert the bleed after a view transition.
 *
 * `swapRootAttributes` removes every attribute on <html> that does not start
 * with `data-astro-`, and the hoisted module scripts only run once per session,
 * so whatever the inline head script set on the first load is gone after the
 * first navigation. This is the same problem `reassertRootState` in motion/
 * index.ts solves for `data-theme` and `js-motion`; it lives in its own module
 * because the bleed is not motion and must survive even if the motion layer
 * refuses to boot.
 *
 * Imported from BaseLayout, so it runs on every page — which is the point: a
 * reader who has opened four scenes should see the site bleeding everywhere,
 * not only on the case-file pages.
 */
import { applyRoot, readStore } from '../lib/gate-store'

function reassert(): void {
  applyRoot(readStore())
}

reassert()
document.addEventListener('astro:after-swap', reassert)
document.addEventListener('astro:page-load', reassert)