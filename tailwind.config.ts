import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        burgundy: "#1b070c",
        maroon: "#2a0d15",
        crimson: "#7a1226",
        gold: "#d9a441",
        cream: "#f6ead0",
      },
    },
  },
  plugins: [],
};

export default config;
