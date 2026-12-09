import '@m3e/web/theme'
import '@m3e/web/avatar'
import '@m3e/web/breadcrumb'
import '@m3e/web/button'
import '@m3e/web/callout'
import '@m3e/web/card'
import '@m3e/web/chips'
import '@m3e/web/dialog'
import '@m3e/web/divider'
import '@m3e/web/heading'
import '@m3e/web/icon'
import '@m3e/web/icon-button'
import '@m3e/web/list'
import '@m3e/web/menu'
import '@m3e/web/nav-bar'
import '@m3e/web/search'
import '@m3e/web/toc'
import '@m3e/web/tooltip'

export type SchemeMode = 'auto' | 'light' | 'dark'

const SCHEME_KEY = 'yatmt-blog-scheme'
const COLOR_KEY = 'yatmt-blog-color'
const DEFAULT_COLOR = '#00AEC9'

const SCHEME_ORDER: SchemeMode[] = ['auto', 'light', 'dark']
const SCHEME_META: Record<SchemeMode, { icon: string; label: string }> = {
  auto: { icon: 'brightness_auto', label: '跟随系统主题' },
  light: { icon: 'light_mode', label: '浅色模式' },
  dark: { icon: 'dark_mode', label: '深色模式' },
}

function getSavedScheme(): SchemeMode {
  const val = localStorage.getItem(SCHEME_KEY)
  return val === 'light' || val === 'dark' || val === 'auto' ? val : 'auto'
}

function getSavedColor(): string {
  return localStorage.getItem(COLOR_KEY) || DEFAULT_COLOR
}

function resolveEffectiveScheme(scheme: SchemeMode): 'light' | 'dark' {
  if (scheme === 'light' || scheme === 'dark') return scheme
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(scheme: SchemeMode, color: string) {
  const themeEl = document.getElementById('app-theme')
  if (themeEl) {
    themeEl.setAttribute('scheme', scheme)
    themeEl.setAttribute('color', color)
  }

  const effective = resolveEffectiveScheme(scheme)
  document.documentElement.dataset.scheme = effective
  document.documentElement.style.colorScheme = effective

  const toggleBtn = document.getElementById('scheme-toggle')
  const toggleIcon = document.getElementById('scheme-toggle-icon')
  if (toggleBtn && toggleIcon) {
    const meta = SCHEME_META[scheme]
    toggleBtn.setAttribute('aria-label', meta.label)
    toggleBtn.setAttribute('title', meta.label)
    toggleIcon.setAttribute('name', meta.icon)
  }

  document.querySelectorAll<HTMLElement>('[data-theme-color]').forEach((item) => {
    const isCurrent = item.dataset.themeColor?.toLowerCase() === color.toLowerCase()
    item.toggleAttribute('aria-current', isCurrent)
  })
}

function initScrollHeader() {
  const topBar = document.querySelector<HTMLElement>('.top-bar')
  if (!topBar) return

  const update = () => {
    topBar.classList.toggle('is-scrolled', window.scrollY > 40)
  }

  update()
  if (!topBar.dataset.scrollBound) {
    topBar.dataset.scrollBound = '1'
    window.addEventListener('scroll', update, { passive: true })
  }
}

function initGlobalSearch() {
  const input = document.getElementById('global-search-input') as HTMLInputElement | null
  const list = document.getElementById('global-search-results')
  const empty = document.getElementById('global-search-empty')
  if (!input || !list || input.dataset.bound) return

  input.dataset.bound = '1'
  const items = Array.from(list.querySelectorAll<HTMLElement>('[data-search-item]'))

  const filter = () => {
    const q = input.value.trim().toLowerCase()
    let shown = 0
    for (const item of items) {
      const hay = item.dataset.searchText || ''
      const match = !q || hay.includes(q)
      item.style.display = match ? '' : 'none'
      if (match) shown += 1
    }
    if (empty) {
      empty.style.display = items.length > 0 && shown === 0 ? '' : 'none'
    }
  }

  input.addEventListener('input', filter)
}

export function initAppChrome() {
  const scheme = getSavedScheme()
  const color = getSavedColor()
  applyTheme(scheme, color)
  initScrollHeader()
  initGlobalSearch()

  const toggleBtn = document.getElementById('scheme-toggle')
  if (toggleBtn && !toggleBtn.dataset.bound) {
    toggleBtn.dataset.bound = '1'
    toggleBtn.addEventListener('click', () => {
      const current = getSavedScheme()
      const next = SCHEME_ORDER[(SCHEME_ORDER.indexOf(current) + 1) % SCHEME_ORDER.length]
      localStorage.setItem(SCHEME_KEY, next)
      applyTheme(next, getSavedColor())
    })
  }

  document.querySelectorAll<HTMLElement>('[data-theme-color]').forEach((item) => {
    if (item.dataset.bound) return
    item.dataset.bound = '1'
    item.addEventListener('click', () => {
      const nextColor = item.dataset.themeColor || DEFAULT_COLOR
      localStorage.setItem(COLOR_KEY, nextColor)
      applyTheme(getSavedScheme(), nextColor)
    })
  })
}

if (typeof window !== 'undefined') {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (getSavedScheme() === 'auto') {
      applyTheme('auto', getSavedColor())
    }
  })

  initAppChrome()
  document.addEventListener('astro:page-load', () => {
    initAppChrome()
  })
}
