# Config validation

`winccoa-test validate` checks TestFramework config files against JSON schemas before they are used.
It runs the validator of [`@winccoa-tools-pack/npm-winccoa-test-framework-config-file-formatter`](https://github.com/winccoa-tools-pack/npm-winccoa-test-framework-config-file-formatter),
which is a dependency of the runner.

```shell
winccoa-test validate WinCC_OA_Test
winccoa-test validate WinCC_OA_Test/TestSuites/suite_x/testProj.X.config
```

Result:

```text
Validated 4 file(s); no issues found.
```

or one line per finding and exit code 1:

```text
WARNING: <path>: schema validation failed: ...
```

## Which schema is used

The file name selects the schema:

| File | Schema |
| --- | --- |
| `testSuite*.config` | test suite: `NAME`, `TEST_PROJECTS` |
| `testProj.*.config` | test project: `ID`, `NAME`, `SUB_PROJS`, `TEST_MANAGERS` |
| `testRuns.config` | test runs |
| `general.config` | global settings |
| `users.config` | users |

For folders `--filter` selects the files, default `*.config`. The config files may contain full-line `#` comments and `%ctrl code%` expressions, the validator understands both.

## Reports

```shell
winccoa-test validate WinCC_OA_Test --report-format sarif --report-file .artifacts/tf-config.sarif --report-root .
```

- `sarif`: GitHub code scanning (`github/codeql-action/upload-sarif`), Jenkins Warnings NG
- `gitlab`: GitLab Code Quality

The checked files must be inside `--report-root`, otherwise no report is written and the exit code is 2.

## Own rules

`--extend <schema>` adds an overlay schema on top of the official one, for example to limit a value in `USER_DATA`. The option can be repeated.

## WinCC OA versions

The configs of the TestFramework can differ slightly between WinCC OA versions. The bundled schemas were verified for 3.21 and 3.22.
With `--oa-version` of another version the command prints a note and still validates.
If a file of another version is reported, compare it with the examples of that installation before changing the file or the schema.

`init` generates configs in the format of 3.21 and 3.22.

## API

```typescript
import { validateConfigs } from '@winccoa-tools-pack/npm-winccoa-test-runner';

const result = await validateConfigs(['WinCC_OA_Test'], { filter: '*.config', version: '3.22' });
if (!result.valid) {
    console.error(result.issues);
}
```

Formatting of the files is done by the formatter itself: `npx winccoa-tf-config-format --check <path>`.

---

<center>Made with ❤️ for and by the WinCC OA community</center>
