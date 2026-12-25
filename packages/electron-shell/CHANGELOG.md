# Changelog

While the version is `0.x`, a breaking change is a minor release with a
migration note here.

## 0.1.0 - unreleased

First version, extracted from the desktop host of the TypeScript frontend
template.

Changes for an application that replaces its own copy of that code:

- Browser permissions are refused by default. List the needed ones in
  `permissions`.
- Pages cannot save files from foreign addresses.
- Extra connection origins go to `connectSrc` instead of an edited policy. Other
  resources still load only from the app.
- Only `preload`, `devTools` and `spellcheck` can be set in `webPreferences`.
- The policy also forbids embedding (`frame-ancestors 'none'`) and is sent with
  error responses.
- `serveApp` throws if `root` is relative or has no `index.html`.
- The package is ESM. The main process entry should be ESM too.
