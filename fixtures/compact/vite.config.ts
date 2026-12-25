import { defineConfig } from "vite";

// No alias for react-native: the web entry of the library must not need one.
export default defineConfig({
  build: { rolldownOptions: { input: ["index.html", "dual-root.html"] }, chunkSizeWarningLimit: 2000 },
});
