import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#09090b",
        violet: "#8b5cf6",
      },
    },
  },
  plugins: [],
};
export default config;
