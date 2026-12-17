import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        cream: {
          50: "#FDFBF6",
          100: "#FAF5EC",
          200: "#F2E9DA",
          300: "#E7D9C3",
        },
        forest: {
          50: "#EEF3EE",
          100: "#D8E3D7",
          300: "#8BA68A",
          500: "#4C6B4E",
          600: "#3A5540",
          700: "#2C4232",
          800: "#203027",
          900: "#161F1A",
        },
        clay: {
          300: "#E0A177",
          400: "#D0824F",
          500: "#B96A37",
          600: "#9A552B",
        },
      },
      fontFamily: {
        sans: [
          "Pretendard Variable",
          "Pretendard",
          "-apple-system",
          "BlinkMacSystemFont",
          "system-ui",
          "Apple SD Gothic Neo",
          "Malgun Gothic",
          "sans-serif",
        ],
        serif: ["Gowun Batang", "Nanum Myeongjo", "serif"],
      },
      boxShadow: {
        soft: "0 18px 45px -25px rgba(32, 48, 39, 0.45)",
        card: "0 10px 30px -20px rgba(32, 48, 39, 0.5)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.7s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
