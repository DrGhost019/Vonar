import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        vonar: {
          crimson: "#641E2B",
          "crimson-dark": "#4B141E",
          pomegranate: "#A83246",
          cream: "#F8F1E7",
          "cream-deep": "#EFE3D3",
          gold: "#D5AD68",
          green: "#315C48",
          "green-dark": "#234435",
          ink: "#23191B",
          muted: "#6B5B5E",
        },
      },
      fontFamily: {
        sans: ['"IRAN Rounded"', "Tahoma", "sans-serif"],
      },
      boxShadow: {
        soft: "0 10px 30px -12px rgba(100, 30, 43, 0.12)",
        card: "0 4px 20px -4px rgba(35, 25, 27, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
