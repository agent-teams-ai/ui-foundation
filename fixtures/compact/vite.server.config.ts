import { defineConfig } from "vite";

// Everything is bundled, so the output runs outside this project.
export default defineConfig({ ssr: { noExternal: true }, build: { ssr: true } });
