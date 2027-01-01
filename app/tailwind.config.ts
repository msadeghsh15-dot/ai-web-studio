import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-vazirmatn)", "Tahoma", "system-ui", "sans-serif"],
      },
      colors: {
        paper: "var(--bg-paper)",
        surface: "var(--bg-surface)",
        recessed: "var(--bg-recessed)",
        ink: "var(--text-ink)",
        muted: "var(--text-muted)",
        brand: "var(--accent-brand)",
        progress: "var(--accent-progress)",
        gold: "var(--accent-gold)",
        amber: "var(--accent-amber)",
        line: "var(--border-line)",
      },
    },
  },
  plugins: [],
};

export default config;
