import type { Config } from "tailwindcss";

// Every value below resolves to a CSS variable declared in src/design/tokens.css. This file only
// maps token names to Tailwind utilities; it must not introduce literal colour or spacing values.
const rgb = (name: string) => `rgb(var(--color-${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    screens: {
      sm: "40rem",
      md: "48rem",
      lg: "64rem",
      xl: "80rem",
    },
    extend: {
      colors: {
        background: rgb("background"),
        surface: {
          DEFAULT: rgb("surface"),
          muted: rgb("surface-muted"),
          raised: rgb("surface-raised"),
        },
        border: { DEFAULT: rgb("border"), strong: rgb("border-strong") },
        foreground: rgb("foreground"),
        muted: rgb("muted"),
        primary: {
          DEFAULT: rgb("primary"),
          hover: rgb("primary-hover"),
          soft: rgb("primary-soft"),
          foreground: rgb("primary-foreground"),
        },
        warning: { DEFAULT: rgb("warning"), soft: rgb("warning-soft") },
        danger: { DEFAULT: rgb("danger"), soft: rgb("danger-soft"), hover: rgb("danger-hover") },
        info: { DEFAULT: rgb("info"), soft: rgb("info-soft") },
        success: { DEFAULT: rgb("success"), soft: rgb("success-soft") },
      },
      fontFamily: {
        sans: "var(--font-sans)",
        serif: "var(--font-serif)",
      },
      fontSize: {
        xs: ["var(--text-xs)", { lineHeight: "var(--leading-xs)" }],
        sm: ["var(--text-sm)", { lineHeight: "var(--leading-sm)" }],
        base: ["var(--text-base)", { lineHeight: "var(--leading-base)" }],
        lg: ["var(--text-lg)", { lineHeight: "var(--leading-lg)" }],
        xl: ["var(--text-xl)", { lineHeight: "var(--leading-xl)" }],
        "2xl": ["var(--text-2xl)", { lineHeight: "var(--leading-2xl)" }],
        "3xl": ["var(--text-3xl)", { lineHeight: "var(--leading-3xl)" }],
        "4xl": ["var(--text-4xl)", { lineHeight: "var(--leading-4xl)" }],
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        DEFAULT: "var(--radius-md)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        raised: "var(--shadow-raised)",
      },
      spacing: {
        sidebar: "var(--sidebar-width)",
        header: "var(--header-height)",
      },
      maxWidth: { content: "var(--content-max)", prose: "var(--prose-max)" },
      minHeight: { touch: "var(--touch-target)" },
      minWidth: { touch: "var(--touch-target)" },
      transitionDuration: { fast: "var(--duration-fast)", base: "var(--duration-base)" },
      transitionTimingFunction: { standard: "var(--ease-standard)" },
    },
  },
  plugins: [],
};

export default config;
