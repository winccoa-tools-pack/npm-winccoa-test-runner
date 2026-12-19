---
name: winccoa-test-suite-structure
description: 'Use when creating, reading or reviewing the WinCC_OA_Test structure of the WinCC OA TestFramework: testRuns.config, testSuite.config, testProj.<id>.config, general.config, sub-projects, test managers, OaTest script placement, and differences between WinCC OA versions. Use before editing any TestFramework config file.'
---

# WinCC OA TestFramework test structure

Validate every change with `winccoa-test validate <path>`. The validator uses the JSON
schemas of `@winccoa-tools-pack/npm-winccoa-test-framework-config-file-formatter`, which
can also format the files (`winccoa-tf-config-format`). Create a working example with
`winccoa-test init <dir>`.

## Layout

```text
WinCC_OA_Test/
  general.config            global settings, {"fileVersion": "1.1"}
  testRuns.config           named test runs, each runs a test suite or other runs
  users.config              optional, users of tests
  Projects/
    Global/                 sub-project loaded into every test project
    Running/                test projects created by the TestFramework (do not commit)
    TfRunnerHost_<ver>/     host project of this runner (do not commit)
    Templates/ Tools/ Stored/   optional, templates, tool sub-projects, stored projects
  TestSuites/
    suite_<name>/
      testSuite.config      NAME and TEST_PROJECTS (ids of the test projects)
      testProj.<id>.config  one test project: ID, SUB_PROJS, TEST_MANAGERS
      sub_<name>/           sub-project with the test scripts
        scripts/tests/libs/classes/<...>/<Name>.ctl
  Results/                  results of runs (do not commit)
```

## Config files

All are JSON. Full-line comments starting with `#` and `%ctrl code%` expressions are allowed
(see the formatter README). File names select the schema: `testSuite*.config`,
`testProj.*.config`, `testRuns.config`, `general.config`, `users.config`.

`testRuns.config`: `TEST_RUNS.<name>` has `DESCRIPTION`, `NAME` and either
`TEST_SUITE: { CONFIG: 'testSuite.config', ID: 'suite_<name>' }` or `TEST_RUNS: [names]`.

`testSuite.config`: `FILE_VERSION`, `NAME`, `TEST_PROJECTS: [ids]`.

`testProj.<id>.config`:

| Key | Meaning |
| --- | --- |
| `ID` | project id, the created project is `<ID>_<WinCC OA version>` |
| `NAME` | display name |
| `SUB_PROJS` | sub-projects of the suite folder (`sub_*`), default: all `sub_*` folders |
| `TEST_MANAGERS` | list of `{ "MANAGER_OPTIONS": "<script below scripts/> -n" }` |
| `WAIT_FOR_MANAGER` | state to wait for before the tests start |
| `PMON_PORT` | pmon port of the test project, default 14999 |
| `LANGS`, `DATA`, `EVENT`, `EXTEND_CONFIG_ENTRIES` | project settings |

## OaTest scripts

- A test script is a CTRL file with a class derived from `OaTest` and a `main` that calls
  `startAll()`. The official template is `data/hsp/templates/scriptEditor/newUnitTest.ctl`
  of the installation.
- Test methods are `public int test*()` and return 0; use assertions such as
  `this.assertEqual(expected, actual, "note")`.
- The manager option names the script relative to `scripts/` (`tests/libs/classes/x/X.ctl -n`).
  `-n` runs without event manager and needs no running project.
- Mirror the library path: the test of `libs/classes/foo/Bar.ctl` is
  `tests/libs/classes/foo/Bar.ctl` and the class is `TstBar`.

## Versions

The configs and schemas were verified for WinCC OA 3.21 and 3.22. Other versions can differ
(file versions, keys). If the validator rejects a file of another version, compare with the
`testProj`/`testSuite` examples of that installation before changing the schema or the file.
The TestFramework classes used by the runner exist from 3.21.
