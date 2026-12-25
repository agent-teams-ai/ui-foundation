globalThis.moduleRan = true;
try {
  globalThis.evalRan = new Function("return true")();
} catch {
  globalThis.evalRan = false;
}
