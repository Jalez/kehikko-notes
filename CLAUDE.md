# Notes — notes for agents

## Behaviour is tested end to end

- What the module does is tested by end-to-end scenarios against the real module. There are no unit or
  integration tests: new behaviour comes with its scenario.
- The use cases are `docs/use-cases.md` (`UC-NOTES-n`; an id is for good). Each is walked by a hand-written scenario
  in `behaviour/*.feature`, tagged `@UC-NOTES-n`, or is on `behaviour/uncovered.json` with the reason, which only
  shrinks. `bun run test` plays them with the protocol's `runFeatures` (`behaviour/features.test.ts`) against the
  real module in a temporary project (`behaviour/world.ts`: the page through its own routes, `/api/notes` and
  `/api/note` with its ticket, and its own rules in `src/wire/footer.ts` and `notes/`; the door through `answer` in
  `doors.ts`), and the protocol's stand-in Kehikot (`fakeKehikot`, `kehikot-module-protocol/testing`), held to the
  manifest. The sentences are bound in `behaviour/steps-page.ts` and `behaviour/steps-agent.ts`; steps say what the
  person or the agent can tell, never layout. CI runs them with `bun test`.
- What only a picture shows (sizes, overflow, snapping) is measured in a browser by `dev/sizes.mjs` and
  `dev/snap.mjs`. There is no `test/` folder: CI runs the typecheck, the scenarios, `check:rows` (the rows in
  `kehikot.rows.json` are what the page declares, and follow the rule) and the shared module-ci's checks and build.

## Releasing

Kehikot installs and updates this module from its GitHub releases, not from `main`.
Nobody tags by hand: merging the version bump is the release.

1. Bump `version` in `package.json` (semver). It is the only place the version
   is written: the manifest reads it.
2. Write `notes/<version>.md`: what a person notices (see `notes/README.md`).
3. Open a PR with both; merge it.
4. On that push to `main`, `.github/workflows/release.yml` (the shared
   `module-release.yml` in Jalez/kehikko-desktop) sees that `package.json`'s
   version is newer than the latest `v*` tag and that the notes exist, creates
   the annotated tag `v<version>` on the merge commit, checks the notes,
   typechecks and tests, then publishes the release "Notes <version>" in the
   same run. A push that keeps the version releases nothing; a newer version
   without notes fails the run. If a check fails nothing is published: fix it
   in a PR with a newer version.
