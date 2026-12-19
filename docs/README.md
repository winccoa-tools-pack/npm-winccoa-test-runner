# Documentation

Documentation of the WinCC OA test runner (`@winccoa-tools-pack/npm-winccoa-test-runner`).

| Document | Content |
| --- | --- |
| [Getting started](getting-started.md) | Install, create a test structure, run the first test |
| [CLI reference](cli-reference.md) | All commands, options and exit codes |
| [Test project life cycle](test-project-lifecycle.md) | Host project, steps, fast iteration loop, how it works |
| [Config validation](config-validation.md) | Validate TestFramework configs, reports, overlay schemas, WinCC OA versions |
| [AI integration](ai-integration.md) | APM skills for users and maintainers, how agents should work with the runner |
| [Troubleshooting](troubleshooting.md) | Known problems and how to find the cause |
| [Testing the runner](development/testing.md) | Unit, integration and real WinCC OA tests |
| [Vision](dev/VISION.md) | Goals of the package |
| [CI integration](automation/CI-INTEGRATION.md) | Workflows of this repository |

## Concepts in one minute

- **Test script**: a CTRL file with an `OaTest` class. Run by `WCCOActrl`.
- **Test suite**: a folder `TestSuites/suite_<name>` with `testSuite.config`, `testProj.<id>.config` and a sub-project `sub_<name>` that holds the test scripts.
- **Test project**: the WinCC OA project that the TestFramework creates for a suite, with the TestFramework and the test sub-project in its config.
- **Host project**: a small registered project that runs `testProject.ctl`, which creates, starts and deletes test projects. The runner creates it automatically.

---

<center>Made with ❤️ for and by the WinCC OA community</center>
