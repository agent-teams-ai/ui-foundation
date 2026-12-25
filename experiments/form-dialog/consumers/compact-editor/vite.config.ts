import { defineConfig } from "vite";
import { tamaguiCss } from "./tamagui-css-plugin.ts";
export const shared = {
  input: { main: "index.html", dual: "dual-root.html", plain: "plain.html" },
  define: { __DEV__: "false", "process.env.NODE_ENV": JSON.stringify("production") },
  resolve: { alias: { "react-native": "react-native-web" }, extensions: [".web.js", ".web.jsx", ".web.ts", ".web.tsx", ".mjs", ".js", ".mts", ".ts", ".jsx", ".tsx", ".json"] },
  optimizeDeps: { esbuildOptions: { resolveExtensions: [".web.js", ".web.jsx", ".web.ts", ".web.tsx", ".mjs", ".js", ".mts", ".ts", ".jsx", ".tsx", ".json"], loader: { ".js": "jsx" } } },
};
export default defineConfig({ ...shared, plugins: [tamaguiCss("/tamagui.config.ts", shared)] });
