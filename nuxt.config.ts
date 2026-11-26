import { parse } from 'yaml'

// 静态网站：npm run generate 会把每份指南预先生成成 HTML（.output/public），交给 nginx 发布
export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  modules: ['@nuxtjs/tailwindcss'],
  css: ['leaflet/dist/leaflet.css', '~/assets/css/main.css'],
  devtools: { enabled: false },
  // 网站的完整网址（例如 https://route.example.com），用来生成分享预览图片和 canonical 链接；
  // build 时从环境变量 NUXT_PUBLIC_SITE_URL 读取（Docker 由 .env 的 SITE_URL 传入），可留空
  runtimeConfig: { public: { siteUrl: '' } },
  app: {
    head: {
      htmlAttrs: { lang: 'zh-Hans' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#090D16' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=Noto+Sans+SC:wght@400;500;700;900&display=swap' }
      ]
    }
  },
  // vue-router 5 在预渲染时需要被打包进服务端代码，否则会出现 __VUE_OPTIONS_API__ is not defined
  build: { transpile: ['vue-router'] },
  // guides/*.yml 在 build 时就解析成数据，浏览器不用下载 YAML 解析器；格式错误会让 build 失败并指出文件
  vite: {
    plugins: [{
      name: 'guides-yaml',
      transform(code: string, id: string) {
        if (!/\.ya?ml$/.test(id)) return
        try { return { code: `export default ${JSON.stringify(parse(code) ?? {})}`, map: null } }
        catch (e: any) { throw new Error(`[指南格式错误] ${id.split('/guides/').pop()}：${e.message}`) }
      }
    }]
  },
  nitro: {
    prerender: { crawlLinks: true, routes: ['/'], failOnError: true }
  }
})
