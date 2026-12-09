export interface SocialLink {
  label: string
  href: string
  icon: string
}

export const site = {
  name: 'Yatmt',
  title: 'Yatmt — 个人博客',
  subtitle: '记录开发、折腾与日常想法',
  bio: '写点代码，记点日常，折腾一切有意思的东西。',
  description: 'Yatmt 的个人博客，记录开发、工具折腾与日常随笔。',
  url: 'https://about.yatmt.site',
  avatar: '/toux.jpg',
  /** 可填入 public/ 下的横幅图片路径（例如 '/banner.webp'），留空则使用 M3E 柔和渐变横幅 */
  bannerImage: '',
  /** 建站日期，用于计算站点统计中的运行天数 */
  startDate: '2026-12-09',
  defaultTheme: {
    color: '#00AEC9',
    variant: 'tonal-spot' as const,
    motion: 'expressive' as const,
  },
  themePresets: [
    { label: '青蓝', color: '#00AEC9' },
    { label: '白音紫', color: '#8E4EC6' },
    { label: '樱粉', color: '#C74B7B' },
    { label: '靛蓝', color: '#3F51B5' },
    { label: '森绿', color: '#2E7D32' },
    { label: '琥珀', color: '#C77700' },
  ],
  nav: [
    { label: '首页', href: '/', icon: 'home' },
    { label: '归档', href: '/archive', icon: 'inventory_2' },
    { label: '分类', href: '/categories', icon: 'folder' },
    { label: '友链', href: '/friends', icon: 'group' },
    { label: '关于', href: '/about', icon: 'person' },
  ],
  social: [
    { label: 'GitHub', href: 'https://github.com/Yatmt', icon: 'code' },
    { label: 'Bilibili', href: 'https://space.bilibili.com/517013017', icon: 'smart_display' },
    { label: 'YouTube', href: 'https://www.youtube.com/yatmt', icon: 'play_circle' },
    { label: 'Email', href: 'mailto:yar20000628@gmail.com', icon: 'mail' },
  ] satisfies SocialLink[],
}
