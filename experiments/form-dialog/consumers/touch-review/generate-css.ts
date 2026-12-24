// Web build step: emit theme/token CSS as a same-origin file for a strict style-src.
import { writeFile } from "node:fs/promises";
import { config } from "./tamagui.config.ts";

await writeFile(new URL("./public/tamagui.css", import.meta.url), config.getCSS());
