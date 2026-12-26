import { defineConfig } from "vite";

// No alias for react-native: the web entry of the library must not need one.
export default defineConfig({
  define: { "process.env": {} }, // Tamagui reads it, and the development server does not replace it
  build: {
    rolldownOptions: { input: ["index.html", "dual-root.html"] },
    chunkSizeWarningLimit: 2000,
  },
});
