import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./node_modules/flowbite-react/dist/**/*.js",
  ],
  theme: {
    extend: {},
  },
  plugins: [require("flowbite-react/plugin/tailwindcss")],
};

export default config;
