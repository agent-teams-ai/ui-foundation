import { createServer, type InlineConfig, type Plugin } from "vite";

// Emits the theme/token CSS as a same-origin file, so strict style-src needs no hash of generated content.
export function tamaguiCss(configModule: string, inlineConfig: InlineConfig): Plugin {
  return {
    name: "tamagui-external-css",
    apply: "build",
    // Every HTML entry needs the sheet, because the provider no longer injects it.
    transformIndexHtml: () => [{ tag: "link", attrs: { rel: "stylesheet", href: "/tamagui.css" }, injectTo: "head-prepend" as const }],
    async generateBundle() {
      const server = await createServer({ ...inlineConfig, configFile: false, appType: "custom", server: { middlewareMode: true, hmr: false, ws: false }, ssr: { noExternal: [/tamagui/, "theme-contract-experiment"] } });
      try {
        const { config } = await server.ssrLoadModule(configModule);
        this.emitFile({ type: "asset", fileName: "tamagui.css", source: config.getCSS() });
      } finally {
        await server.close();
      }
    },
  };
}
