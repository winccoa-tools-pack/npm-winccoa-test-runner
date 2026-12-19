---
name: test-runner-maintenance
description: 'Use when developing, fixing, reviewing or releasing the npm-winccoa-test-runner package itself: executor, host project, test project steps, config validation, scaffold, CLI, bundled testProject.ctl, unit, integration and real WinCC OA tests. Not for using the runner to test a WinCC OA project.'
---

# Maintain the WinCC OA test runner

Users of the runner follow `winccoa-test-runner-usage`. Test structure and config formats are
in `winccoa-test-suite-structure`.

## Layout

| Path | Content |
| --- | --- |
| `src/api/executor.ts` | runs one test script through `WCCOActrl` (`runProcess`) |
| `src/api/host-project.ts` | creates, registers and removes the host project, installs `testProject.ctl` |
| `src/api/test-project.ts` | life cycle steps through `testProject.ctl`, split after `create` to prepare the project |
| `src/api/project-config.ts` | sets login-prompting UI managers (`-m gedi`, `-m para`) to manual start in `config/progs` |
| `src/api/config-validation.ts` | runs the validator bin of the formatter package |
| `src/api/scaffold.ts` | generates the `WinCC_OA_Test` structure |
| `src/utils/process.ts` | spawn with abort, timeout and log file |
| `src/utils/registry.ts` | registered project lookup that survives broken registry entries |
| `src/utils/package-root.ts` | finds `resources/` from `src`, `dist/cjs` and `dist/esm` |
| `resources/ctrl/testProject.ctl` | bundled WinCC OA script (see below) |
| `test/unit`, `test/integration` | tests without WinCC OA |
| `test/oa` | tests with a real installation (`npm run test:oa`) |

## Rules

- The library never writes to stdout or stderr. Use `log()` from `utils/logger.ts`, the CLI
  registers a sink with `--verbose`. `json` and `junit` reports go to a file.
- Do not use `getProjectByProjectPath` of the core, it throws when the registry has an entry
  without install directory. Use `findRegisteredProject`.
- `WCCOActrl` finds scripts only in `scripts/` folders of the project and its sub-projects.
  Never pass absolute script paths (`toScriptArgument`).
- Paths in WinCC OA config files use `/`. Keep config rendering in pure functions
  (`renderHostConfig`, `renderTestStructure`) and unit test them.
- Do not register sub-project `Global` in the host project: pmon replaces entries by the
  path of an already registered project of the same id.
- `pmon -autofreg -status` reports status in its exit code, check the registry instead.
- The registry cache of the core reloads asynchronously, poll after register and unregister.

## Bundled `testProject.ctl`

The script is copied unchanged from the WinCC OA repository (`Test/CtrlTF/WinCC_OA_Test/Projects/
TfCustomized/scripts/testProject.ctl`) and works from WinCC OA 3.21. It is a temporary copy
until it is published with WinCC OA 3.22 or as open source. It is encrypted when the package
is built (winccoa-crypt-action, not available yet). Keep the file byte-identical and do not
change its interface; known quirk: `startTestManagers` only fails when `validateTests()` fails too.

## Checks before a commit

```shell
npm run style-fix      # eslint, prettier, markdownlint
npm run build
npm run test:unit
npm run test:integration
npm run test:oa        # needs WinCC OA 3.21+, about 80 s, no license needed
```

`test:oa` creates a host project and a test project in the temp folder, runs an OaTest in it,
deletes everything and unregisters the host and `sub_real`. If a run is killed, remove leftover
projects with `winccoa-test host remove` and unregister `sub_real`.

## Pitfalls on Windows

- `.NET` file APIs use the process folder, not the PowerShell location: use absolute paths.
- A killed run leaves pmon, `postgres` and `node` (JavaScript manager) processes that lock the
  project folder. Stop them before deleting `Projects/Running`.
- Do not run the real tests concurrently, pmon port 14999 is used by the test project.
- Never use `prettier --write` on `test/` or `.md` outside `src`: it reformats unrelated files.
