# Testing the runner

| Command | Tests | Needs WinCC OA |
| --- | --- | --- |
| `npm run test:unit` | `test/unit`: process helper, logger, scaffold, validation, steps, host config | no |
| `npm run test:integration` | `test/integration`: CLI commands (`discover`, `parse`, `init`, `validate`, reports) | no |
| `npm run test:oa` | `test/oa`: host project, test project, OaTest run, start, test manager, clean up | 3.21 or newer, no license |
| `npm test` | style check, build, unit tests | no |

## Real WinCC OA tests

`test/oa/real-winccoa.test.ts` uses a real installation. It

1. scaffolds a test structure in the temp folder,
2. runs the step `create`, which registers a host project and creates the test project,
3. runs the OaTest of the suite in it with `executeTest` and `standalone: true`,
4. runs `stop,delete`, removes the host project and unregisters `sub_real`.

No license is needed, the started project runs in demo mode. It takes about 80 seconds. The highest installed 3.21+ version is used, `WINCCOA_TEST_VERSION=3.22` selects one. Without a suitable installation the tests are skipped.

Do not run them in parallel with other runs that use the pmon port 14999.

If a run was killed, see [Troubleshooting](troubleshooting.md) to clean up.

## Style

`npm run style-fix` runs eslint, prettier and markdownlint. Prettier and eslint only cover `src/`.

---

<center>Made with ❤️ for and by the WinCC OA community</center>
