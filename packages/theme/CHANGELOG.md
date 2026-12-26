# Changelog

While the version is `0.x`, a breaking change is a minor release with a
migration note here.

## 0.2.0

The theme API is unchanged. Install this version alongside
`@agent-teams/ui-tamagui@0.2.0`. A theme-only consumer can upgrade independently.

## 0.1.1

No change in the code or the API. This is the first version that the release workflow
publishes itself, through npm trusted publishing. `0.1.0` was uploaded by hand.

- The README says that the package is on npm.

## 0.1.0

First version, moved from the private theme contract experiment.

Changes for code written against the experiment:

- `contrastFailures` is now `checkContrast`, and each failure also has `minimum`.
- The new required role `controlBorder` is the outline of a field, at least 3:1 on
  `surface` and `panel`. `border` is too light for that in most themes.
- The check has seven new pairs: `text/border`, `muted/border`, `danger/surface`,
  `controlBorder/surface`, `controlBorder/panel`, `focus/surface` and `focus/panel`. A theme that passed before can fail now.
- An override of `undefined` keeps the base color instead of throwing.
- Colors are returned in lowercase.
- `themeFromDtcg` from `/dtcg` replaces a product's own color conversion.
