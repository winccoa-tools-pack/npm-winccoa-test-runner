---
name: winccoa-test-runner-usage
description: 'Use when running, debugging or iterating on WinCC OA OaTest tests with the winccoa-test CLI or the test runner API: scaffold a test structure, validate configs, create a test project without starting it, run one test script in seconds, parse results, or drive the test project life cycle step by step. Not for changing the runner itself.'
---

# Use the WinCC OA test runner

Package: `@winccoa-tools-pack/npm-winccoa-test-runner`, CLI `winccoa-test`.
Maintaining the runner itself is covered by `test-runner-maintenance`. The layout and
config formats of the test structure are covered by `winccoa-test-suite-structure`.

## Pick the right workflow

| Goal | Workflow |
| --- | --- |
| Start a new test structure | `winccoa-test init <dir> --suite <name>` |
| Check configs before using them | `winccoa-test validate <dir-or-file>` |
| Iterate on a test script | `project --steps create` once, then `run --standalone` as often as needed |
| Run the whole suite like the TestFramework | `project --steps create,start,startTestManagers,cleanUpAfterTest` |
| Evaluate an existing result | `winccoa-test parse --result-file <fullResult.json>` |

Always validate configs with `winccoa-test validate` before running them. It reports schema
errors as `WARNING:` lines and exits with 1.

## Fast loop: test project without starting it

Creating a test project is slow (about 25 s), running an OaTest in it is not (about 0.3 s).
A project that was only created, not started, is enough for tests that do not need the event
manager, because the TestFramework sub-project and the test sub-project are part of its config.

```shell
winccoa-test project --config <WinCC_OA_Test>/TestSuites/suite_x/testProj.X.config --steps create
winccoa-test run --standalone --project <WinCC_OA_Test>/Projects/Running/X_3.22 \
  --file <path of the test script>
# edit the test, run again ...
winccoa-test project --config <...testProj.X.config> --steps stop,delete
```

- The script path may be absolute, the runner shortens it to the part below `scripts/`
  because `WCCOActrl` does not find scripts by absolute path.
- Without `--standalone` the control manager connects to the event manager, so the project
  must be running.
- Tests that need data points or drivers need a started project (`--steps start`).

## Project life cycle steps

`project --config <testProj.*.config> --steps a,b,c` runs the bundled `testProject.ctl`
(WinCC OA 3.21 or newer). Steps run in the given order, the first failure stops the run.

| Step | Exit code on failure | Effect |
| --- | --- | --- |
| `create` | 1 | creates and registers the test project below `Projects/Running` |
| `start` | 2 | starts pmon and the managers |
| `startTestManagers` | 3 | runs the test managers of the config |
| `stop` | 4 | stops the project |
| `delete` | 5 | deletes the project |
| `cleanUpAfterTest` | 4 or 5 | `stop` and `delete` |

Default steps: `create,start,startTestManagers`. The output of the script is written to
`<host project>/log/testProject_<time>.log`, its path is printed. Read it first on failure.

A failed `start` leaves pmon and its managers running, finish with `--steps stop,delete`.
`start` needs a project that reports the state started. The default project has a GEDI
(`WCCOAui -m gedi`) that waits for a login, so pmon never reports the project as started and
the step fails after `--start-timeout` seconds (default 60). The runner therefore sets such UI
managers (`-m gedi`, `-m para`, without `-user` or `-n`) to manual start in `config/progs`
before `start` and `startTestManagers` (`--no-headless` disables this; `create,start` in one
call runs as two script calls). A missing license is no problem, the project runs in demo mode.

## Host project

`WCCOActrl` only runs in a registered project, and `testProject.ctl` needs the TestFramework
classes. The runner therefore creates a minimal host project `TfRunnerHost_<version>` on first
use (below `<test root>/Projects`, or `~/.winccoa-test-runner`, override with
`WINCCOA_TEST_RUNNER_HOME`), registers it and copies the script into its `scripts/` folder.

- `winccoa-test host ensure` creates it, `winccoa-test host remove` unregisters and deletes it.
- `--host-project <name>` uses an existing registered project instead, for example a
  `TfCustomized` project. It must have the TestFramework sub-project in its config.
- The test root (`WinCC_OA_Test`) is found by walking up from the config to `testRuns.config`
  and stored as `[testFramework] installPath` of the host project.

## Version

`--oa-version <v>` selects the installation, default is the highest installed 3.21+ version.
WinCC OA 3.20 and older do not ship the TestFramework classes used by the life cycle script.

## Reports and output

- `json` and `junit` output is written to a file, never to stdout or stderr
  (`--output-file`, defaults `test-results.json`, `test-results.xml`, `discovered-tests.json`).
- Diagnostics go to stderr only with `--verbose`.

## API

```typescript
import {
    scaffoldTestStructure, validateConfigs, runTestProjectSteps, executeTest,
} from '@winccoa-tools-pack/npm-winccoa-test-runner';

const { testProjectConfig } = scaffoldTestStructure({ targetDir: 'WinCC_OA_Test' });
const validation = await validateConfigs(['WinCC_OA_Test'], { filter: '*.config' });
const created = await runTestProjectSteps({ configPath: testProjectConfig, steps: ['create'] });
```

## Pitfalls

- Sub-project ids (`sub_<name>`) are registered machine-wide by the TestFramework and stay
  registered after `delete`. Use unique names and unregister leftovers.
- Config files may differ between WinCC OA versions. The bundled schemas were verified for
  3.21 and 3.22; `validate --oa-version 3.20` prints a note.
- Do not write own checks that parse `WCCOActrl` output on stdout, read the result files.
