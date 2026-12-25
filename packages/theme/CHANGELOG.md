# Changelog

While the version is `0.x`, a breaking change is a minor release with a
migration note here.

## 0.1.0 - unreleased

First version, moved from the private theme contract experiment.

Changes for code written against the experiment:

- `contrastFailures` is now `checkContrast`, and each failure also has `minimum`.
- The check has four new pairs: `text/border`, `danger/surface`, `focus/surface`
  and `focus/panel`. A theme that passed before can fail now.
- An override of `undefined` keeps the base color instead of throwing.
- Colors are returned in lowercase.
- `themeFromDtcg` from `/dtcg` replaces a product's own color conversion.
