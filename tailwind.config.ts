import type { Config } from 'tailwindcss'

export default {
  content: ['./app.vue', './layouts/**/*.vue', './pages/**/*.vue', './components/**/*.{vue,ts}'],
  theme: {
    // 断点：只有 4 档
    screens: { sm: '640px', md: '768px', lg: '1024px', xl: '1280px' },

    // 间距：整体替换（不保留 Tailwind 默认刻度），只剩 0/px + 11 档 token
    spacing: {
      0: '0px', px: '1px',
      1: 'var(--space-1)', 2: 'var(--space-2)', 3: 'var(--space-3)', 4: 'var(--space-4)',
      5: 'var(--space-5)', 6: 'var(--space-6)', 8: 'var(--space-8)', 10: 'var(--space-10)',
      12: 'var(--space-12)', 16: 'var(--space-16)', 20: 'var(--space-20)',
    },

    // 颜色：只用语义名，指向 RGB 三元组变量
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      inherit: 'inherit',
      paper: 'rgb(var(--color-paper) / <alpha-value>)',
      surface: 'rgb(var(--color-surface) / <alpha-value>)',
      'surface-muted': 'rgb(var(--color-surface-muted) / <alpha-value>)',
      ink: 'rgb(var(--color-ink) / <alpha-value>)',
      'ink-soft': 'rgb(var(--color-ink-soft) / <alpha-value>)',
      'ink-faint': 'rgb(var(--color-ink-faint) / <alpha-value>)',
      accent: 'rgb(var(--color-accent) / <alpha-value>)',
      'accent-hover': 'rgb(var(--color-accent-hover) / <alpha-value>)',
      'accent-soft': 'rgb(var(--color-accent-soft) / <alpha-value>)',
      border: 'rgb(var(--color-border) / <alpha-value>)',
      'border-strong': 'rgb(var(--color-border-strong) / <alpha-value>)',
      danger: 'rgb(var(--color-danger) / <alpha-value>)',
      coral: 'rgb(var(--color-coral) / <alpha-value>)',
      'coral-text': 'rgb(var(--color-coral-text) / <alpha-value>)',
      online: 'rgb(var(--color-online) / <alpha-value>)',
      skeleton: 'rgb(var(--color-skeleton) / <alpha-value>)',
      'on-accent': 'rgb(var(--color-on-accent) / <alpha-value>)',
      overlay: 'rgb(var(--color-overlay) / <alpha-value>)',
      'input-bg': 'rgb(var(--color-input-bg) / <alpha-value>)',
      'border-glass': 'rgb(var(--color-border-glass) / <alpha-value>)',
      'on-cta': 'rgb(var(--color-on-cta) / <alpha-value>)',
    },

    // 渐变底图（值来自 tokens.css，组件只写 bg-cta / bg-iridescent / bg-glass）
    backgroundImage: {
      cta: 'var(--gradient-cta)',
      iridescent: 'var(--gradient-iridescent)',
      glass: 'var(--gradient-glass)',
    },

    // 字体族：只用 4 个系统栈变量
    fontFamily: {
      sans: 'var(--font-sans)',
      serif: 'var(--font-serif)',
      'serif-latin': 'var(--font-serif-latin)',
      mono: 'var(--font-mono)',
    },

    // 字重：只保留 4 档
    fontWeight: { normal: '400', medium: '500', semibold: '600', bold: '700' },

    // 字号：整体替换为 7 档，行高与字距成对绑定
    fontSize: {
      display: ['var(--text-display)', { lineHeight: 'var(--leading-display)', letterSpacing: '-0.01em' }],
      h1: ['var(--text-h1)', { lineHeight: 'var(--leading-h1)', letterSpacing: '-0.01em' }],
      h2: ['var(--text-h2)', { lineHeight: 'var(--leading-h2)', letterSpacing: '-0.01em' }],
      h3: ['var(--text-h3)', { lineHeight: 'var(--leading-h3)', letterSpacing: '0em' }],
      body: ['var(--text-body)', { lineHeight: 'var(--leading-body)', letterSpacing: '0em' }],
      small: ['var(--text-small)', { lineHeight: 'var(--leading-small)', letterSpacing: '0em' }],
      caption: ['var(--text-caption)', { lineHeight: 'var(--leading-caption)', letterSpacing: '0.02em' }],
    },

    // 圆角：整体替换为 5 档 + none（不再有 rounded 默认档）
    borderRadius: {
      none: '0px',
      sm: 'var(--radius-sm)', md: 'var(--radius-md)', lg: 'var(--radius-lg)', xl: 'var(--radius-xl)', pill: 'var(--radius-pill)',
    },

    // 阴影：整体替换为 5 档
    boxShadow: {
      none: 'none',
      sm: 'var(--shadow-sm)', md: 'var(--shadow-md)', lg: 'var(--shadow-lg)', pill: 'var(--shadow-pill)', focus: 'var(--shadow-focus)', glow: 'var(--shadow-glow)',
    },

    extend: {
      maxWidth: {
        content: 'var(--container-content)',
        wide: 'var(--container-wide)',
        prose: 'var(--measure-prose)',
      },
      minWidth: { touch: 'var(--size-touch)' },
      minHeight: { touch: 'var(--size-touch)' },
      width: { 'empty-art': 'var(--size-empty-art)', 'avatar-sm': 'var(--avatar-sm)', 'avatar-md': 'var(--avatar-md)', 'avatar-lg': 'var(--avatar-lg)' },
      height: { 'avatar-sm': 'var(--avatar-sm)', 'avatar-md': 'var(--avatar-md)', 'avatar-lg': 'var(--avatar-lg)' },
      spacing: { 'nav-pill': 'var(--size-nav-pill)', 'icon-tile': 'var(--size-icon-tile)', 'online-pill': 'var(--size-online-pill)' },
      transitionTimingFunction: {
        DEFAULT: 'var(--ease-out)',
        out: 'var(--ease-out)',
        spring: 'var(--ease-spring)',
      },
    },
  },
} satisfies Config