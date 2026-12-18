import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
    "./hooks/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-body)", "sans-serif"],
        display: ["var(--font-display)", "sans-serif"],
      },
      colors: {
        primary: {
          50: "#eefaf3",
          100: "#d8f3e2",
          200: "#b6e8cb",
          300: "#8bd8ad",
          400: "#57be87",
          500: "#2e9668",
          600: "#227d57",
          700: "#1d6347",
          800: "#1a4f3a",
          900: "#173f2f",
        },
        accent: {
          50: "#fff7ed",
          100: "#ffedd5",
          200: "#fed7aa",
          300: "#fdba74",
          400: "#fb923c",
          500: "#f97316",
          600: "#ea580c",
          700: "#c2410c",
          800: "#9a3412",
          900: "#7c2d12",
        },
        surface: {
          50: "#f8fafc",
          100: "#f1f5f9",
          200: "#e2e8f0",
          300: "#cbd5e1",
        },
      },
      boxShadow: {
        card: "0 10px 24px -18px rgba(15, 23, 42, 0.3)",
        float: "0 16px 30px -20px rgba(46, 150, 104, 0.75)",
      },
      keyframes: {
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        "slide-up": "slideUp 0.45s ease-out both",
        "fade-in": "fadeIn 0.35s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
