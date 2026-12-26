---
id: architecture.releases
type: architecture
status: active
owner: ui/maintainers
summary: Release the packages to npm, publish a first version and recover a failed release.
---

# Package releases

The [npm release workflow](../../.github/workflows/npm-release.yml) publishes the
archive that CI checked for the same `main` commit, without packing it again. All
registry writes go through the organization's
[npm publisher](https://github.com/agent-teams-ai/.github/blob/main/docs/npm-trusted-publishing.md).
There is no npm token.

| Release | Packages | State |
| --- | --- | --- |
| `Electron shell` | `@agent-teams/electron-shell` | Published since `0.1.0`, later versions are automatic |
| `UI components` | `@agent-teams/ui-theme` and `@agent-teams/ui-tamagui`, one version | Not published, set up for the first publication, see [below](#ui-packages) |

Releases do not wait for each other.

## Release a new version

1. In a pull request, change `version` in the package and describe the changes in
   its `CHANGELOG.md`. While versions are `0.x`, a breaking change is a minor
   release with a migration note.
2. If the [trusted publisher](#first-version) of the package has expired, create
   it again. Then merge.
3. After the package workflow passes on `main`, the release starts by itself. It
   uploads the version under a temporary tag, installs it from npm, runs the same
   consumer as in CI, and only then moves `latest`. The temporary
   `candidate-run-<run id>` tag stays as a record.

A commit that changes the package without a new version publishes nothing. The run
summary says so. An automatic run only uploads new versions. Moving `latest` to a
version that is already on npm needs a manual run, so later commits do not undo a
rollback. Deprecated versions and versions older than `latest` are refused.

## First version

npm needs an existing package before trusted publishing can be set up. This is
done once for each package by an owner of the `agent-teams` npm organization. The
example is the Electron shell. The UI packages take the same steps with the
[differences below](#ui-packages).

1. The repository has an `npm` environment that allows only the `main` branch.
2. Run `npm release` on `main`. It stops after `prepare`, with the SHA-256 of the
   archive in the summary. Until step 6, do not merge changes to the package or to
   `.node-version`: they change the archive.

   ```sh
   gh workflow run npm-release.yml --ref main -f release="Electron shell" -f version=0.1.0
   ```

3. Download the archive of that run and compare its checksum with the summary:

   ```sh
   gh run download <run id> --name npm-release-<run id>-1 --dir release
   cd release
   shasum -a 256 ./*.tgz
   ```

4. Publish exactly this file. A local `npm pack` can give other bytes:

   ```sh
   npm login
   npm publish ./agent-teams-electron-shell-0.1.0.tgz --access public --tag bootstrap --provenance=false --ignore-scripts --registry=https://registry.npmjs.org/
   ```

   npm can also set `latest`, so do the next steps right away.
5. In the npm settings of the package, add a trusted publisher: GitHub Actions,
   organization `agent-teams-ai`, repository `ui-foundation`, workflow
   `npm-release.yml`, environment `npm`. Allow both `npm publish` and
   `npm dist-tag`.
6. Run the workflow again as in step 2. It compares the version on npm with the
   archive, installs it, runs the consumer and confirms `latest`.
7. Remove the temporary tag: `npm dist-tag rm @agent-teams/electron-shell bootstrap`.

npm [expires](https://docs.npmjs.com/trusted-publishers) a new trusted publisher
that has no successful publication within two days. Step 6 publishes nothing, so
expect to create it again just before the next version.

## If a release fails

- **Before the upload:** fix the cause and run the workflow manually.
- **During or after the upload:** do not repeat the upload and do not raise the
  version to hide the problem. First check what is on npm, then follow
  [Qualification and recovery](https://github.com/agent-teams-ai/.github/blob/main/docs/npm-trusted-publishing.md#qualification-and-recovery).
- **The consumer fails:** `latest` does not move. Release a fix as a new version. If the
  check itself was at fault, a manual run repeats it and moves `latest`.
  After a first publication, `latest` can already point to the bad version. Remove
  it with `npm dist-tag rm <package> latest`.
- A manual run releases only the version it names. If `main` already has another
  version, release that one instead.
- Use a new manual run, not "Re-run failed jobs", because artifact names include
  the attempt.

## UI packages

They are released after the [template has moved to the archives](ui-packages-plan.md#release-rules).
Until the first publication a run of `npm release` publishes nothing.

- Both packages have the same version, also when only one of them has changed. The
  peer dependency of `ui-tamagui` on `ui-theme` is that exact version, so change
  it as well.
- The first publication is one step for both packages. Step 2 of
  [First version](#first-version) prepares both archives:

  ```sh
  gh workflow run npm-release.yml --ref main -f release="UI components" -f version=0.1.0
  ```

  Do steps 3, 4 and 5 for both, `ui-theme` first, because `ui-tamagui` cannot be
  installed without it.
- Before step 6, check that **both** packages are on npm. Each command must print
  the version:

  ```sh
  npm view @agent-teams/ui-theme@0.1.0 version --registry=https://registry.npmjs.org/
  npm view @agent-teams/ui-tamagui@0.1.0 version --registry=https://registry.npmjs.org/
  ```

  With only one of them the manual run fails. With none it passes, but only
  prepares the archives again, so its success confirms nothing.
- Step 6 is one run for both. It installs them from npm and repeats the checks of
  the archives in both fixtures and three browsers. Only after it, do step 7 for
  both packages.
