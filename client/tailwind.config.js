/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        md: {
          ink: "#10100F",
          mist: "#DDDBD6",
          accent: "#FF1A00",
          accentLight: "#FF5C4D",
          slate: "#D3D1CC",
          panel: "#1E1E1C",
          muted: "#5E5C57",
          mutedOnDark: "#ADABA4",
        },
      },
      fontFamily: {
        display: ["Montserrat", "system-ui", "sans-serif"],
        body: ['"Source Sans 3"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
