# Getting started

## Requirements

- Node.js 20 or newer
- A WinCC OA installation. The commands `discover`, `run` and `parse` work with 3.19 and newer, the commands `project` and `host` need 3.21 or newer because the TestFramework classes they use first shipped with 3.21.
- For `project`: the TestFramework sub-project of the installation (`TestFramework_<version>`).

## Install

```shell
npm install -g @winccoa-tools-pack/npm-winccoa-test-runner
```

The CLI is available as `winccoa-test` and `winccoa-test-runner`.

## Create a test structure

```shell
winccoa-test init WinCC_OA_Test --suite example
```

This creates:

```text
WinCC_OA_Test/
  general.config
  testRuns.config
  Projects/Global/...
  TestSuites/suite_example/
    testSuite.config
    testProj.Example.config
    sub_example/scripts/tests/libs/classes/example/Example.ctl   <- the test
```

Existing files are kept, `--force` replaces them. The suite name must start with a letter and contain only letters and digits, it becomes the folder, the project id and the sub-project name.

## Validate the configs

```shell
winccoa-test validate WinCC_OA_Test
```

Prints `Validated 4 file(s); no issues found.` or one `WARNING:` line per problem and exits with 1. See [Config validation](config-validation.md).

## Run the test

Create the test project once. This registers a host project, runs `testProject.ctl` in it and creates the project `Example_<version>` below `WinCC_OA_Test/Projects/Running` (about 25 seconds):

```shell
winccoa-test project --config WinCC_OA_Test/TestSuites/suite_example/testProj.Example.config --steps create
```

Run the test script in it. It is not started, `--standalone` runs the script without event manager:

```shell
winccoa-test run --standalone --project WinCC_OA_Test/Projects/Running/Example_3.22 \
  --file WinCC_OA_Test/TestSuites/suite_example/sub_example/scripts/tests/libs/classes/example/Example.ctl
```

Edit the test and run the last command again as often as needed. Finish with:

```shell
winccoa-test project --config WinCC_OA_Test/TestSuites/suite_example/testProj.Example.config --steps stop,delete
```

Use `--oa-version 3.21` to pick a version, otherwise the highest installed 3.21+ version is used.

## Next

- [Test project life cycle](test-project-lifecycle.md) explains the steps, the host project and when a project has to be started.
- [CLI reference](cli-reference.md) lists all options.

---

<center>Made with ❤️ for and by the WinCC OA community</center>
