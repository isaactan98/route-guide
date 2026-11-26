import type { Config } from 'tailwindcss'

export default {
  content: ['./app/**/*.{vue,ts}'],
  theme: {
    extend: {
      colors: {
        pit: '#090D16', panel: '#0F172A', rim: '#1E293B', ink: '#E2E8F0', dim: '#94A3B8',
        ember: '#FF4500', redline: '#EF4444', caution: '#F59E0B', sky: '#38BDF8'
      },
      fontFamily: {
        display: ['"Chakra Petch"', '"Noto Sans SC"', 'system-ui', 'sans-serif'],
        body: ['"Noto Sans SC"', '"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif']
      }
    }
  }
} satisfies Config
