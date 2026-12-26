# Changelog

While the version is `0.x`, a breaking change is a minor release with a
migration note here.

## 0.2.0

### Migration from 0.1.x

1. Install `@agent-teams/ui-theme@0.2.0` and `@agent-teams/ui-tamagui@0.2.0`
   together. Native apps also need `react-native-safe-area-context@~5.11.1`.
2. Give the installer a stable ID in the application entry point, for example
   `installThemeStyles("my-product", () => config.getCSS())`. Every feature in
   a document uses that config. Remove installers from embedded features. Emit
   `<meta name="ui-theme-owner" content="my-product" />` in server and static
   HTML before hydration to retain extra server-generated rules.
3. Remove portal hosts added solely for Dialog. The native dialog now uses
   a React Native Modal. Test dismissal, keyboard layout and focus return with
   your navigation stack. A native read-only field can lose focus. Keep the
   value in application state and announce the outcome separately.

To roll back, restore both pins, the lock file and the previous entry point
together. Rebuild native applications after changing native dependencies.

## 0.1.1

No change in the code or the API. This is the first version that the release workflow
publishes itself, through npm trusted publishing. `0.1.0` was uploaded by hand.

- The peer dependency on `@agent-teams/ui-theme` is `0.1.1`, so update both together.
- The README says that the package is on npm.

## 0.1.0

First version: `Button`, `Dialog`, `TextField`, `createUiConfig`,
`toTamaguiTheme` and `installThemeStyles`.
