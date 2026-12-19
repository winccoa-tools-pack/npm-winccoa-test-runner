# CLI reference

```text
winccoa-test [global options] <command> [command options]
```

## Global options

| Option | Meaning |
| --- | --- |
| `--project <path>` | WinCC OA project path (default: current folder) |
| `--install-path <path>` | WinCC OA installation path |
| `--oa-version <version>` | WinCC OA version, for example `3.22` (default: highest installed 3.21+ for `project`, `host`, `validate`) |
| `--verbose` | Diagnostics of the library on stderr |

## Machine-readable output

`json` and `junit` reports are always written to a file and never to stdout or stderr, because other output (for example of WinCC OA tools) could corrupt them. The command prints `Report written to <path>`. Use `--output-file` to choose the file, otherwise the default name in the current folder is used.

## `init [dir]`

Create a `WinCC_OA_Test` structure with an example suite.

| Option | Default | Meaning |
| --- | --- | --- |
| `[dir]` | `WinCC_OA_Test` | Root folder |
| `-s, --suite <name>` | `example` | Suite name, letters and digits |
| `--force` | | Replace existing files |

## `validate <paths...>`

Validate TestFramework configs. See [Config validation](config-validation.md).

| Option | Default | Meaning |
| --- | --- | --- |
| `--filter <pattern>` | `*.config` | File filter for folders |
| `--profile <ctrltf\|squish>` | `ctrltf` | Schema variant of `testSuite` |
| `--extend <schema>` | | Overlay schema, can be repeated |
| `--report-format <sarif\|gitlab>` | | Write a report |
| `--report-file <path>` | | File of the report |
| `--report-root <dir>` | current folder | Base of the paths in the report, checked files must be inside |

Exit codes: 0 valid, 1 findings, 2 usage error (missing path, invalid options).

## `project`

Run steps of the test project life cycle, needs WinCC OA 3.21+. See [Test project life cycle](test-project-lifecycle.md).

| Option | Default | Meaning |
| --- | --- | --- |
| `-c, --config <path>` | required | `testProj.<id>.config` of the suite |
| `--steps <list>` | `create,start,startTestManagers` | Comma separated: `create`, `start`, `startTestManagers`, `stop`, `delete`, `cleanUpAfterTest` |
| `--host-project <name>` | automatic | Registered project that runs the script |
| `--host-dir <path>` | automatic | Folder of the automatically created host project |
| `--start-timeout <seconds>` | script default 60 | Time the project may take to start |
| `--no-headless` | headless | Keep UI managers that ask for a login in the start mode of the project, see [Headless](test-project-lifecycle.md#headless-test-projects) |
| `--timeout <ms>` | `1800000` | Timeout of the whole run |

Prints the steps, the host project, the path of the log file and the result.

Exit codes: 0 success, 1 a step failed (the result names the step), 2 the run could not be started (unknown step, missing config, no installation).

## `host ensure` / `host remove`

Create and register the host project, or unregister and delete it.

| Option | Meaning |
| --- | --- |
| `--test-root <path>` | Root of the test structure, the host project lives in `<test root>/Projects` |
| `--host-dir <path>` | Folder of the host project |

## `discover`

| Option | Default | Meaning |
| --- | --- | --- |
| `-s, --subdirectory <path>` | `scripts` | Folder to search |
| `-o, --output <console\|json>` | `console` | Output format |
| `--output-file <path>` | `discovered-tests.json` | File of the `json` output |

## `run`

Execute test scripts. Needs `--file`, `--test` or `--all`.

| Option | Default | Meaning |
| --- | --- | --- |
| `-f, --file <path>` | | Test script, absolute or relative to the project |
| `-t, --test <id>` | | Single test case |
| `-a, --all` | | All tests of the project |
| `--standalone` | off | Run with `-n`, the project does not have to run |
| `--timeout <ms>` | `60000` | Timeout per script |
| `-o, --output-format <console\|json\|junit>` | `console` | Output format of the result |
| `--output-file <path>` | `test-results.json` / `test-results.xml` | File of `json` and `junit` |

The project name is looked up in the WinCC OA project registry, also when `--project` points to a sub-folder. A script is passed to `WCCOActrl` relative to its `scripts/` folder.

## `parse`

Parse an existing `fullResult.json`.

| Option | Default | Meaning |
| --- | --- | --- |
| `-r, --result-file <path>` | `fullResult.json` of the project | Result file |
| `-f, --format <auto\|json\|log>` | `auto` | Format |
| `-o, --output <console\|json\|junit>` | `console` | Output format |
| `--output-file <path>` | `test-results.json` / `test-results.xml` | File of `json` and `junit` |

Exit code 1 when tests failed or aborted.

## Environment

| Variable | Meaning |
| --- | --- |
| `WINCCOA_TEST_RUNNER_HOME` | Folder of host projects when no test root is known (default `~/.winccoa-test-runner`) |
| `WINCCOA_TEST_VERSION` | Version used by `npm run test:oa` |

---

<center>Made with ❤️ for and by the WinCC OA community</center>
