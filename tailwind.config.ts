import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    container: { center: true, padding: "1.25rem", screens: { "2xl": "1240px" } },
    extend: {
      colors: {
        bg: "hsl(var(--bg) / <alpha-value>)",
        surface: "hsl(var(--surface) / <alpha-value>)",
        "surface-2": "hsl(var(--surface-2) / <alpha-value>)",
        border: "hsl(var(--border) / <alpha-value>)",
        fg: "hsl(var(--fg) / <alpha-value>)",
        muted: "hsl(var(--muted) / <alpha-value>)",
        subtle: "hsl(var(--subtle) / <alpha-value>)",
        accent: { DEFAULT: "hsl(var(--accent) / <alpha-value>)", fg: "hsl(var(--accent-fg) / <alpha-value>)", text: "hsl(var(--accent-text) / <alpha-value>)" },
        danger: "hsl(var(--danger) / <alpha-value>)",
        warn: "hsl(var(--warn) / <alpha-value>)",
        lvl: {
          claimed: "hsl(var(--lvl-claimed) / <alpha-value>)",
          demonstrated: "hsl(var(--lvl-demonstrated) / <alpha-value>)",
          defended: "hsl(var(--lvl-defended) / <alpha-value>)",
          verified: "hsl(var(--lvl-verified) / <alpha-value>)",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      fontSize: {
        "display": ["clamp(2.5rem, 5.5vw, 4.25rem)", { lineHeight: "1.02", letterSpacing: "-0.035em", fontWeight: "650" }],
        "h1": ["2rem", { lineHeight: "1.15", letterSpacing: "-0.025em", fontWeight: "650" }],
        "h2": ["1.375rem", { lineHeight: "1.3", letterSpacing: "-0.015em", fontWeight: "600" }],
        "h3": ["1.0625rem", { lineHeight: "1.4", letterSpacing: "-0.01em", fontWeight: "600" }],
      },
      borderRadius: { xl: "14px", "2xl": "18px", "3xl": "24px" },
      boxShadow: {
        card: "0 1px 0 0 hsl(var(--fg) / 0.04) inset, 0 1px 2px hsl(220 60% 2% / 0.12)",
        lift: "0 12px 40px -12px hsl(220 60% 2% / 0.45)",
        glow: "0 0 0 1px hsl(var(--accent) / 0.35), 0 8px 30px -6px hsl(var(--accent) / 0.35)",
      },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
        "pulse-ring": { "0%": { transform: "scale(.9)", opacity: ".7" }, "100%": { transform: "scale(1.6)", opacity: "0" } },
        "sheet-up": { "0%": { transform: "translateY(100%)" }, "100%": { transform: "translateY(0)" } },
        // Uses the independent `scale` property so it composes with Tailwind's translate-based centering.
        "pop-in": { "0%": { opacity: "0", scale: ".96" }, "100%": { opacity: "1", scale: "1" } },
        "fade-in": { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
      },
      animation: {
        shimmer: "shimmer 1.6s infinite",
        "pulse-ring": "pulse-ring 1.4s cubic-bezier(0.2,0.6,0.4,1) infinite",
        "sheet-up": "sheet-up .32s cubic-bezier(0.16,1,0.3,1)",
        "pop-in": "pop-in .2s cubic-bezier(0.16,1,0.3,1)",
        "fade-in": "fade-in .2s ease-out",
      },
    },
  },
  plugins: [],
};
export default config;
