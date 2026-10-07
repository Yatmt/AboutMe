import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'

export default defineConfig({
  // Canonical origin. Feeds every canonical URL, og:url and the RSS links.
  site: 'https://about.yatmt.site',
  output: 'static',
  // No sitemap integration. @astrojs/sitemap was a declared-but-unused
  // dependency, and registering it crashed the build back on Astro 4.16:
  // 3.7.4 read an Astro internals field (`_routes`) that 4.x no longer
  // provided. The site has since moved to Astro 7 and the integration was
  // never re-added — check that a compatible release exists before wiring
  // it back in.
  integrations: [mdx()],
  markdown: {
    shikiConfig: {
      // `css-variables` emits custom properties instead of baked-in hex, so the
      // token colours are defined in global.css against the site palette
      // rather than importing github's rainbow — and they can flip with
      // [data-theme]. A fixed `github-light` theme painted a white box with
      // dark text onto the dark theme.
      theme: 'css-variables',
      wrap: true,
    },
  },
})
