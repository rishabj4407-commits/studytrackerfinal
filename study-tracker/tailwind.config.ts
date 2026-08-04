import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

// Design language: "Lamplight" — a late-night study desk.
// Deep ink background, glass panels, and a single warm amber glow
// (the desk lamp) used sparingly for progress/streaks/focus states.
// Indigo is the secondary "ink" accent for subjects/links; emerald and
// coral read as done/overdue against the dark surface.
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#0B0E14",
          900: "#0F1420",
          800: "#141A28",
          700: "#1B2333",
          600: "#28324A",
        },
        glass: {
          border: "rgba(255,255,255,0.08)",
          fill: "rgba(255,255,255,0.045)",
          fillHover: "rgba(255,255,255,0.07)",
        },
        lamp: {
          DEFAULT: "#F5A623",
          soft: "#F7C260",
          glow: "rgba(245,166,35,0.35)",
        },
        indigo: {
          DEFAULT: "#6366F1",
          soft: "#8B8EF7",
        },
        success: "#34D399",
        danger: "#F87171",
        text: {
          primary: "#E8EAED",
          muted: "#8B92A8",
          faint: "#5B6478",
        },
      },
      fontFamily: {
        display: ["'Fraunces'", "ui-serif", "Georgia", "serif"],
        sans: ["'Inter'", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      backdropBlur: {
        xs: "2px",
      },
      boxShadow: {
        glass: "0 8px 32px rgba(0,0,0,0.35)",
        glow: "0 0 40px rgba(245,166,35,0.18)",
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "lamp-pulse": {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "0.9" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.35s ease-out",
        "lamp-pulse": "lamp-pulse 3.5s ease-in-out infinite",
      },
    },
  },
  plugins: [animate],
} satisfies Config;
