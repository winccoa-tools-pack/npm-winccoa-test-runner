# Test project life cycle

The TestFramework creates a WinCC OA project for every test suite, starts it, runs the test managers and deletes it. The runner can run these steps one by one. The main use is a fast loop: create the project once, then run the test scripts in it as often as needed.

Requires WinCC OA 3.21 or newer.

## Steps

`winccoa-test project --config <testProj.<id>.config> --steps a,b,c`

| Step | Exit code of the script on failure | Effect |
| --- | --- | --- |
| `create` | 1 | Creates and registers the test project below `Projects/Running` |
| `start` | 2 | Starts pmon and the managers |
| `startTestManagers` | 3 | Runs the test managers of the config |
| `stop` | 4 | Stops the project |
| `delete` | 5 | Deletes the project |
| `cleanUpAfterTest` | 4 or 5 | `stop` and `delete` |

Steps run in the given order. The first failure stops the run, the result names the failed step. Default: `create,start,startTestManagers`.

The output of the script is written to `<host project>/log/testProject_<time>.log`. Read this file first when a step fails.

## Fast loop

Creating a project takes about 25 seconds. Running an OaTest in a created project takes a fraction of a second:

```shell
winccoa-test project --config <...>/testProj.X.config --steps create
winccoa-test run --standalone --project <...>/Projects/Running/X_3.22 --file <test script>
# change the test, repeat the last command
winccoa-test project --config <...>/testProj.X.config --steps stop,delete
```

This works without starting the project, because the config of the created project contains the TestFramework and the test sub-project.
`--standalone` runs the script with `-n`, without event manager.
A test that needs data points, drivers or other managers needs a started project (`--steps create,start`) and `run` without `--standalone`.

## Host project

`WCCOActrl` only runs in a registered project. The classes used by `testProject.ctl` are only found when the TestFramework sub-project is part of that project. The runner creates a minimal host project for that on first use:

- Folder `<test root>/Projects/TfRunnerHost_<version>`, or `~/.winccoa-test-runner/TfRunnerHost_<version>` when the test root is unknown. The test root is the folder with `testRuns.config` above the config file.
- Config with the installation, the TestFramework sub-project and `[testFramework] installPath = <test root>`.
- Registered with `WCCILpmon -autofreg`, so it shows in the project administration.
- `testProject.ctl` is copied into its `scripts/` folder. `WCCOActrl` does not find scripts by absolute path, only in the `scripts/` folders of the project.

Commands: `winccoa-test host ensure` creates the project, `winccoa-test host remove` unregisters and deletes it. Add `Projects/TfRunnerHost_*/` to `.gitignore`, `init` does this.

To use an existing project, for example a `TfCustomized` project of your repository, pass `--host-project <name>`. It must have the TestFramework sub-project in its config.

## The script `testProject.ctl`

The runner contains a copy of `testProject.ctl` of the WinCC OA repository (`resources/ctrl/testProject.ctl`). It is a temporary copy: the script is supposed to be published with WinCC OA 3.22 or as open source, then the copy is removed. The package is going to encrypt it when it is built.

Call: `WCCOActrl testProject.ctl <config> -proj <host> -n -ETM.WinCCOA.TestFramework.project.steps=<steps> [-ETM.WinCCOA.TestFramework.project.autoStartTimeOut=<seconds>]`.

Known quirk of the script: `startTestManagers` only fails when `validateTests()` fails as well.

## Headless test projects

The default project template starts a UI manager with `-m gedi`. It asks for a login. Nobody answers in a test project, so the manager never initializes and pmon never reports the project as started: `start` waits until the timeout.

The runner prevents this. Before a step that starts the project (`start`, `startTestManagers`) it sets the start mode of UI managers with `-m gedi` or `-m para`
in the `config/progs` of the test project to `manual`. Managers with `-user` or `-n` are left alone, they do not prompt.
The command prints `Manual start: UI manager ...` for each changed manager.
Steps `create,start` in one call run as two script calls (`create`, then the rest) so the project can be prepared in between.

This is done by the runner and does not need a hook in the project.
The TestFramework of the WinCC OA repository solves the same problem in a hook class of the internal `TfCustomized` project,
which cannot be used outside of it and is not used by the bundled `testProject.ctl`.
Use `--no-headless` (API: `headless: false`) to keep the start modes of the project.

## Registered sub-projects

The TestFramework registers the sub-projects of a suite (`sub_<name>`) machine-wide. They stay registered after `delete`.
When a sub-project id is already registered with another path, the TestFramework registers it again with the new path.
Use unique sub-project names. Unregister leftovers with the project administration or `WCCILpmon -unreg <id>`.

## Failure handling

- A failed `start` leaves pmon and its managers running. Finish with `--steps stop,delete`.
- A killed run can leave `postgres`, `node` (JavaScript manager) and WinCC OA processes that lock the project folder. Stop them before deleting the folder.
- `start` needs a project that can start. A project that stays in the state `Starting` fails the step after `--start-timeout` seconds.
  The usual cause is a UI manager that waits for a login, see [Headless test projects](#headless-test-projects).
  A missing license is no problem, the project runs in demo mode.

See [Troubleshooting](troubleshooting.md).

---

<center>Made with ❤️ for and by the WinCC OA community</center>
