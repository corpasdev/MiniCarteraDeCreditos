import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./node_modules/flowbite-react/dist/**/*.js",
  ],
  theme: {
    extend: {
      colors: {
        app: {
          bg: "var(--app-bg)",
          card: "var(--app-card)",
          text: "var(--app-text)",
          active: "var(--app-active)",
          primary: "var(--app-primary)",
          secondary: "var(--app-secondary)",
          surface: "var(--app-surface)",
          muted: "var(--app-muted)",
          border: "var(--app-border)",
        },
      },
    },
  },
  plugins: [require("flowbite-react/plugin/tailwindcss")],
};

export default config;
