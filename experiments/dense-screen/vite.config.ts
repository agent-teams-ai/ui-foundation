import { defineConfig } from "vite";

// The same settings as fixtures/compact. No Tamagui compiler: the packages do not use one either.
export default defineConfig({
  define: { "process.env": {} },
  build: { chunkSizeWarningLimit: 2000 },
});
