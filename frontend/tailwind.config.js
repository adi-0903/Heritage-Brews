import forms from '@tailwindcss/forms';
import containerQueries from '@tailwindcss/container-queries';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        velvet: "#180407",
        garnet: "#570B19",
        ruby: "#9D1834",
        gold: "#D5A044",
        champagne: "#F3E6D2",
        background: "#180407",
        surface: "#180407",
        primary: "#D5A044",
        secondary: "#F3E6D2",
        "on-background": "#F3E6D2",
        "on-surface": "#F3E6D2",
        "on-primary": "#180407",
      },
      fontFamily: {
        headline: ["Cormorant Garamond", "Georgia", "serif"],
        serif: ["Cormorant Garamond", "Georgia", "serif"],
        body: ["Inter", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        label: ["Inter", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
      },
    },
  },
  plugins: [
    forms,
    containerQueries,
  ],
};
