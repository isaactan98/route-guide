/* 每页的标题、介绍和分享预览（WhatsApp / Facebook / Telegram 读的是 og: 标签）。
   页面是 build 时预先生成的，所以这些标签直接写在 HTML 里，分享链接就能显示。 */
export function usePageSeo(opts: { title: string; description?: string; image?: string; path: string }) {
  const site = (useRuntimeConfig().public.siteUrl || '').replace(/\/$/, '')
  const abs = (p?: string) => (p && site && p.startsWith('/') ? site + p : p)
  useSeoMeta({
    title: opts.title,
    description: opts.description,
    ogTitle: opts.title,
    ogDescription: opts.description,
    ogType: 'website',
    ogSiteName: '车友路线指南',
    ogLocale: 'zh_CN',
    ogUrl: site ? site + opts.path : undefined,
    ogImage: abs(opts.image),
    twitterCard: opts.image ? 'summary_large_image' : 'summary'
  })
  if (site) useHead({ link: [{ rel: 'canonical', href: site + opts.path }] })
}
