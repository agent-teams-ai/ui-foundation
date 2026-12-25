const { contextBridge } = require("electron");
contextBridge.exposeInMainWorld("bridge", { sandboxed: process.sandboxed });
globalThis.preloadLeak = true;
