/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        bg: "#0B0B0F",
        "surface-solid": "#14141A",
        gold: "#E9B44C",
        "gold-light": "#F6D27A",
        crimson: "#B3263F",
        success: "#22C55E",
        warning: "#F59E0B",
        danger: "#EF4444",
        muted: "#9A9AA5",
      },
      borderRadius: {
        card: "16px",
      },
    },
  },
  plugins: [],
};
