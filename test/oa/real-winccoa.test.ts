import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PmonComponent } from '@winccoa-tools-pack/npm-winccoa-core';
import { executeTest } from '../../src/api/executor.js';
import { removeHostProject } from '../../src/api/host-project.js';
import { listSupportedVersions } from '../../src/api/oa-install.js';
import { scaffoldTestStructure } from '../../src/api/scaffold.js';
import { runTestProjectSteps } from '../../src/api/test-project.js';
import { findRegisteredProject } from '../../src/utils/registry.js';

/**
 * Tests with a real WinCC OA installation (3.21 or newer, default: the highest installed version,
 * or WINCCOA_TEST_VERSION). They register a host project, create a test project, start it and run
 * its test manager. The project runs in demo mode, no license is needed. Without installation the
 * tests are skipped.
 */
const version = process.env.WINCCOA_TEST_VERSION ?? listSupportedVersions()[0];
const skip = version ? false : 'no WinCC OA 3.21+ installation found';

test(
    'real WinCC OA: create a test project, run its OaTest standalone, delete it',
    { skip },
    async (t) => {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), 'oa-real-'));
        const hostDir = path.join(root, `TfHostReal_${version}`);
        const base = { version, hostDir, testRoot: root, timeout: 5 * 60 * 1000 };
        const { testProjectConfig } = scaffoldTestStructure({ targetDir: root, suiteName: 'real' });

        t.after(async () => {
            await runTestProjectSteps({
                ...base,
                configPath: testProjectConfig,
                steps: ['stop', 'delete'],
            }).catch(() => undefined);
            await removeHostProject({ version, hostDir }).catch(() => undefined);

            // the TestFramework registers the sub-projects of the suite and does not unregister them
            const pmon = new PmonComponent();
            pmon.setVersion(version);
            await pmon.unregisterProject('sub_real').catch(() => undefined);
            fs.rmSync(root, { recursive: true, force: true });
        });

        await t.test('create registers the host project and creates the test project', async () => {
            const result = await runTestProjectSteps({
                ...base,
                configPath: testProjectConfig,
                steps: ['create'],
            });

            const log = fs.readFileSync(result.logFile, 'utf8');
            assert.equal(
                result.success,
                true,
                `exit code ${result.exitCode}, ${result.failedStep}\n${log}`,
            );
            assert.equal(result.hostProject.created, true);
            assert.ok(
                await findRegisteredProject(hostDir, { exact: true }),
                'host project registered',
            );
            assert.ok(fs.existsSync(path.join(hostDir, 'scripts', 'testProject.ctl')));
            assert.match(log, /has been created successfully/);
        });

        const projectDir = path.join(root, 'Projects', 'Running', `Real_${version}`);

        await t.test(
            'the OaTest of the suite runs in the created project without starting it',
            async () => {
                const script = path.join(
                    root,
                    'TestSuites',
                    'suite_real',
                    'sub_real',
                    'scripts',
                    'tests',
                    'libs',
                    'classes',
                    'real',
                    'Real.ctl',
                );

                const exitCode = await executeTest(script, {
                    projectPath: projectDir,
                    version,
                    standalone: true,
                    timeout: 120000,
                });

                assert.equal(exitCode, 0);
            },
        );

        await t.test(
            'the project starts although the default project has a GEDI that asks for a login',
            async () => {
                const result = await runTestProjectSteps({
                    ...base,
                    configPath: testProjectConfig,
                    steps: ['start', 'startTestManagers'],
                    autoStartTimeout: 120,
                });

                const log = fs.readFileSync(result.logFile, 'utf8');
                assert.equal(
                    result.success,
                    true,
                    `exit code ${result.exitCode}, ${result.failedStep}\n${log}`,
                );
                assert.deepEqual(result.headlessManagers, ['-m gedi']);
            },
        );

        await t.test('delete removes the test project', async () => {
            const result = await runTestProjectSteps({
                ...base,
                configPath: testProjectConfig,
                steps: ['stop', 'delete'],
            });

            assert.equal(
                result.success,
                true,
                `exit code ${result.exitCode}, ${result.failedStep}`,
            );
            assert.equal(fs.existsSync(projectDir), false);
            assert.equal(result.hostProject.created, false, 'host project is reused');
        });

        await t.test('removing the host project unregisters it', async () => {
            assert.equal(await removeHostProject({ version, hostDir }), true);
            assert.equal(await findRegisteredProject(hostDir, { exact: true }), undefined);
            assert.equal(fs.existsSync(hostDir), false);
        });
    },
);
