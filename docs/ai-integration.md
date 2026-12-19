# AI integration

The repository contains [APM](https://github.com/microsoft/apm) skills in two packages, one for users of the runner and one for people who maintain it:

| Package | Skill | Use |
| --- | --- | --- |
| `.apm/skills/usage` | `winccoa-test-runner-usage` | Workflows (init, validate, fast loop, life cycle steps), flags, pitfalls |
| `.apm/skills/usage` | `winccoa-test-suite-structure` | Layout and config formats of the `WinCC_OA_Test` structure, OaTest placement, versions |
| `.apm/skills/maintenance` | `test-runner-maintenance` | Architecture, rules, checks, pitfalls of this package |

`apm.yml` of the repository references both packages. A project that only uses the runner installs the usage package:

```shell
apm install winccoa-tools-pack/npm-winccoa-test-runner/.apm/skills/usage
```

## How an agent should work with the runner

1. Create or read the structure (`init`, skill `winccoa-test-suite-structure`).
2. Run `winccoa-test validate <path>` after every change of a config file. It is deterministic and quick, and its `WARNING:` lines say what to fix.
3. Create the test project once (`project --steps create`) and iterate with `run --standalone`. Do not create and delete a project for every try.
4. On a failed `project` run read the log file named in the output.
5. Read results from the files written by `--output-file`, do not parse stdout.
6. Stop and delete the project when done (`--steps stop,delete`) and check for leftover processes after a failed `start`.

## Extending the skills

The skills are plain markdown with a YAML header. Keep the `description` in single quotes (a colon in an unquoted description breaks the header), the `name` equal to the folder name,
and put facts that were checked on a real installation in them. A new skill is picked up when it is listed in the `apm.yml` of its package.

The user maintains further skills with the same structure in `winccoa-native-gui-test-framework`.

---

<center>Made with ❤️ for and by the WinCC OA community</center>
