// Minimal desktop host: the built compact fixture over an `app:` scheme with the strict content policy.
// Products use the shared Electron shell instead.
const { app, BrowserWindow, net, protocol } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const root = process.env.FIXTURE_ROOT;
const policy =
  "default-src 'self'; script-src 'self'; style-src 'self' 'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.whenReady().then(async () => {
  protocol.handle("app", async (request) => {
    const { pathname } = new URL(request.url);
    const file = path.resolve(root, `.${pathname === "/" ? "/index.html" : pathname}`);
    if (!file.startsWith(root + path.sep)) return new Response(null, { status: 400 });
    const source = await net.fetch(pathToFileURL(file).toString());
    const headers = new Headers(source.headers);
    headers.set("Content-Security-Policy", policy);
    return new Response(source.body, { status: source.status, headers });
  });
  const window = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  await window.loadURL("app://local/?saveDelay=1000");
});
