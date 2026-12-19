# Troubleshooting

## `project` fails with exit code 2 ("No WinCC OA 3.21+ installation found")

The life cycle script needs the TestFramework classes of WinCC OA 3.21 or newer. Install a newer version or pass `--oa-version`.

## `TestFramework sub-project not found`

The installation has no `TestFramework_<version>` folder. Install the TestFramework component of WinCC OA.

## A step fails

Read the log file printed by the command (`<host project>/log/testProject_<time>.log`). Typical entries:

| Message | Cause |
| --- | --- |
| `Project ... does not exist` while deleting | The project was removed from the registry but its folder is still there. Stop the processes that lock the folder and delete it |
| `Timeout ... while waiting for pmon 'localhost:14999'` | The project config has no `pmonPort = 14999`, the project was only partly created (for example a killed `create`). Run `--steps stop,delete`, remove the folder and create it again |
| `has the state 'Starting' instead of the expected state 'Started'` | A manager does not come up. The usual cause is a UI manager (`-m gedi`) that waits for a login: the runner sets it to manual start, unless you use `--no-headless`. Otherwise see the logs in the test project's `log` folder |
| `Cannot open file` for a script | `WCCOActrl` only finds scripts in the `scripts/` folders of the project, not by absolute path. The runner shortens paths for `run`; for own calls use the path below `scripts/` |
| `The project is not yet registered` | `WCCOActrl` only runs in registered projects. Use `host ensure` or `--host-project` |

## A killed or failed run left processes

A failed `start` or a killed run can leave `WCCILpmon`, `WCCILevent`, `postgres`, `node` (JavaScript manager) and `WCCOAui` processes. They lock the project folder. Stop them (or run `--steps stop,delete`) before deleting `Projects/Running`.

## The registry has leftovers

The TestFramework registers `sub_<name>` sub-projects and does not unregister them. Unregister them with the project administration or `WCCILpmon -unreg <id>`. The host project is removed with `winccoa-test host remove`.

## `getProjectByProjectPath` throws "Project install directory is not set"

This is a problem of the core library with a broken entry in the registry. The runner does not use that function and checks the entries one by one.

## Output of tools breaks my JSON

Use `--output-file`. `json` and `junit` are never written to stdout.

## Collecting information

Run with `--verbose` to see what the runner executes (stderr), and attach the log file of the script to an issue.

---

<center>Made with ❤️ for and by the WinCC OA community</center>
