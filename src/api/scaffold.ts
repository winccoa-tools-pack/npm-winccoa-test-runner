/**
 * Scaffold of the `WinCC_OA_Test` structure used by the WinCC OA TestFramework.
 *
 * The generated configs use the format of WinCC OA 3.21 and 3.22. Other versions can differ slightly,
 * the validator (`validateConfigs`) reports what does not fit its schemas.
 */

import * as fs from 'fs';
import * as path from 'path';

export interface ScaffoldOptions {
    /** Root folder of the test structure, for example `./WinCC_OA_Test`. */
    targetDir: string;

    /** Name of the suite, creates `TestSuites/suite_<suiteName>`. Default: `example`. */
    suiteName?: string;

    /** Replace files that already exist. */
    force?: boolean;
}

export interface ScaffoldResult {
    root: string;
    suiteId: string;

    /** Path of the generated `testProj.<id>.config`, the input of `project` steps. */
    testProjectConfig: string;

    created: string[];
    skipped: string[];
}

const NAME_PATTERN = /^[A-Za-z][A-Za-z0-9]*$/;

function capitalize(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Content of all files of the structure, keyed by the path relative to the root (with `/`).
 */
export function renderTestStructure(suiteName = 'example'): {
    files: Map<string, string>;
    suiteId: string;
    testProjectConfig: string;
} {
    if (!NAME_PATTERN.test(suiteName)) {
        throw new Error(
            `Invalid suite name "${suiteName}": use letters and digits, starting with a letter`,
        );
    }

    const id = capitalize(suiteName);
    const suiteDir = `TestSuites/suite_${suiteName}`;
    const subDir = `${suiteDir}/sub_${suiteName}`;
    const testScript = `tests/libs/classes/${suiteName}/${id}.ctl`;
    const testProjectConfig = `${suiteDir}/testProj.${id}.config`;

    const files = new Map<string, string>();

    files.set('general.config', '{\n  "fileVersion": "1.1"\n}\n');

    files.set(
        'testRuns.config',
        `${JSON.stringify(
            {
                TEST_RUNS: {
                    [suiteName]: {
                        DESCRIPTION: `Tests of ${suiteName}`,
                        NAME: id,
                        TEST_SUITE: { CONFIG: 'testSuite.config', ID: `suite_${suiteName}` },
                    },
                },
            },
            null,
            2,
        )}\n`,
    );

    files.set(
        '.gitignore',
        '# Projects created and started by the TestFramework\nProjects/Running/\nProjects/TfRunnerHost_*/\n# Results of test runs\nResults/\n',
    );

    files.set(
        'README.md',
        `# WinCC OA tests

Test structure for the WinCC OA TestFramework (WinCC OA 3.21 and newer).

| Path | Content |
| --- | --- |
| \`testRuns.config\` | Test runs, each one runs a test suite |
| \`TestSuites/suite_*\` | One folder per test suite |
| \`Projects/Global\` | Sub-project that is loaded into every test project |

Validate the configs and run a suite step by step:

\`\`\`shell
winccoa-test validate .
winccoa-test project --config ${testProjectConfig} --steps create,start,startTestManagers,cleanUpAfterTest
\`\`\`
`,
    );

    files.set(
        'Projects/Global/README.md',
        '# Global test project\n\nThis project is loaded into all test projects.\n',
    );
    files.set('Projects/Global/config/config.level', '[general]\nlang = "en_US.utf8"\n');

    files.set(
        `${suiteDir}/testSuite.config`,
        `${JSON.stringify(
            { FILE_VERSION: '1.0', NAME: `Tests of ${suiteName}`, TEST_PROJECTS: [id] },
            null,
            2,
        )}\n`,
    );

    files.set(
        testProjectConfig,
        `${JSON.stringify(
            {
                FILE_VERSION: '1.0',
                ID: id,
                NAME: `${id} tests`,
                SUB_PROJS: [`sub_${suiteName}`],
                WAIT_FOR_MANAGER: 'ProjEnvProjectState::DbUpdate',
                TEST_MANAGERS: [{ MANAGER_OPTIONS: `${testScript} -n` }],
            },
            null,
            2,
        )}\n`,
    );

    files.set(
        `${suiteDir}/README.md`,
        `# Test suite ${suiteName}\n\nThe test scripts are in \`sub_${suiteName}/scripts/${testScript}\`.\n`,
    );

    files.set(
        `${subDir}/scripts/${testScript}`,
        `// $License: NOLICENSE
/** Example OaTest.

  @file $relPath
  @test Example test of the scaffolded test suite
  @copyright MIT
 */

//-----------------------------------------------------------------------------
#uses "classes/oaTest/OaTest" // oaTest basic class

//-----------------------------------------------------------------------------
/** Example test, replace it with tests of your own code. */
class Tst${id} : OaTest
{
  /**
    @test The test framework starts the test and reports the assertions.
   */
  public int testAddition()
  {
    this.assertEqual(4, 2 + 2, "2 + 2 equals 4");

    return 0;
  }
};

//-----------------------------------------------------------------------------
void main(...)
{
  va_list list;
  int count = va_start(list);
  Tst${id} test;
  test.cla.readArguments(list, count);
  va_end(list);

  test.startAll();
}
`,
    );

    return { files, suiteId: id, testProjectConfig };
}

/**
 * Create the test structure. Existing files are kept unless `force` is set.
 */
export function scaffoldTestStructure(options: ScaffoldOptions): ScaffoldResult {
    const root = path.resolve(options.targetDir);
    const { files, suiteId, testProjectConfig } = renderTestStructure(options.suiteName);

    const created: string[] = [];
    const skipped: string[] = [];

    for (const [relativePath, content] of files) {
        const target = path.join(root, ...relativePath.split('/'));
        if (fs.existsSync(target) && !options.force) {
            skipped.push(relativePath);
            continue;
        }
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, content, 'utf-8');
        created.push(relativePath);
    }

    return {
        root,
        suiteId,
        testProjectConfig: path.join(root, ...testProjectConfig.split('/')),
        created,
        skipped,
    };
}
