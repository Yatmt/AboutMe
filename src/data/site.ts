export interface SocialLink {
  label: string
  href: string
  icon: string
}

export const site = {
  name: 'Yatmt',
  title: 'Yatmt — 个人博客',
  subtitle: '记录开发、折腾与日常想法',
  description: 'Yatmt 的个人博客，记录开发、工具折腾与日常随笔。',
  url: 'https://about.yatmt.site',
  avatar: '/toux.jpg',
  defaultTheme: {
    color: '#00AEC9',
    variant: 'tonal-spot' as const,
    motion: 'expressive' as const,
  },
  themePresets: [
    { label: '青蓝', color: '#00AEC9' },
    { label: '靛蓝', color: '#3F51B5' },
    { label: '森绿', color: '#2E7D32' },
    { label: '琥珀', color: '#C77700' },
    { label: '绯红', color: '#B3261E' },
  ],
  nav: [
    { label: '首页', href: '/', icon: 'home' },
    { label: '文章', href: '/blog', icon: 'article' },
    { label: '归档', href: '/archive', icon: 'inventory_2' },
    { label: '关于', href: '/about', icon: 'person' },
  ],
  social: [
    { label: 'GitHub', href: 'https://github.com/Yatmt', icon: 'code' },
    { label: 'Bilibili', href: 'https://space.bilibili.com/517013017', icon: 'smart_display' },
    { label: 'YouTube', href: 'https://www.youtube.com/yatmt', icon: 'play_circle' },
    { label: 'Email', href: 'mailto:yar20000628@gmail.com', icon: 'mail' },
  ] satisfies SocialLink[],
}
