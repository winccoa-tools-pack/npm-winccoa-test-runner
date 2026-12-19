import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
    renderHostConfig,
    installScripts,
    TEST_PROJECT_SCRIPT,
} from '../../src/api/host-project.js';
import {
    buildScriptArgs,
    findTestRoot,
    parseSteps,
    DEFAULT_TEST_PROJECT_STEPS,
} from '../../src/api/test-project.js';
import { compareVersions, resolveVersion } from '../../src/api/oa-install.js';
import { toScriptArgument } from '../../src/utils/script-path.js';

function makeTempDir(): string {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'winccoa-test-runner-'));
}

test('parseSteps: accepts a list and rejects unknown steps', () => {
    assert.deepEqual(parseSteps('create, start'), ['create', 'start']);
    assert.deepEqual(parseSteps(['stop', 'delete']), ['stop', 'delete']);
    assert.throws(() => parseSteps('create,launch'), /Unknown step: launch/);
    assert.throws(() => parseSteps(''), /Unknown step/);
});

test('buildScriptArgs: script and config first, ETM options for steps and timeout', () => {
    assert.deepEqual(
        buildScriptArgs('Host_3.22', 'C:/t/testProj.X.config', ['create', 'start'], 90),
        [
            'testProject.ctl',
            'C:/t/testProj.X.config',
            '-proj',
            'Host_3.22',
            '-n',
            '-log',
            '+stderr',
            '-ETM.WinCCOA.TestFramework.project.steps=create,start',
            '-ETM.WinCCOA.TestFramework.project.autoStartTimeOut=90',
        ],
    );
    assert.ok(DEFAULT_TEST_PROJECT_STEPS.includes('startTestManagers'));
    assert.ok(
        !buildScriptArgs('H', 'c', ['create']).some((arg) => arg.includes('autoStartTimeOut')),
    );
});

test('findTestRoot: walks up to the folder with testRuns.config', () => {
    const root = makeTempDir();
    try {
        const suite = path.join(root, 'TestSuites', 'suite_a');
        fs.mkdirSync(suite, { recursive: true });
        fs.writeFileSync(path.join(root, 'testRuns.config'), '{}');
        const config = path.join(suite, 'testProj.A.config');
        fs.writeFileSync(config, '{}');

        assert.equal(findTestRoot(config), root);
        assert.equal(findTestRoot(path.join(os.tmpdir(), 'nothing', 'x.config')), undefined);
    } finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});

test('renderHostConfig: test framework sub-project, own folder and test root', () => {
    const config = renderHostConfig({
        installPath: 'C:\\Program Files\\Siemens\\WinCC_OA\\3.22\\',
        testFrameworkPath: 'C:\\Program Files\\Siemens\\WinCC_OA\\3.22\\TestFramework_3.22',
        hostDir: 'D:\\tests\\Projects\\TfRunnerHost_3.22',
        version: '3.22',
        testRoot: 'D:\\tests\\',
    });

    assert.equal(
        config,
        [
            '[general]',
            'pvss_path = "C:/Program Files/Siemens/WinCC_OA/3.22"',
            'proj_path = "C:/Program Files/Siemens/WinCC_OA/3.22/TestFramework_3.22"',
            'proj_path = "D:/tests/Projects/TfRunnerHost_3.22"',
            'proj_version = "3.22"',
            'langs = "en_US.utf8"',
            'pmonPort = 5999',
            '[testFramework]',
            'installPath = "D:/tests"',
            '',
        ].join('\n'),
    );
});

test('renderHostConfig: no testFramework section without a test root', () => {
    const config = renderHostConfig({
        installPath: '/opt/WinCC_OA/3.22',
        testFrameworkPath: '/opt/WinCC_OA/3.22/TestFramework_3.22',
        hostDir: '/home/u/.winccoa-test-runner/TfRunnerHost_3.22',
        version: '3.22',
    });

    assert.ok(!config.includes('[testFramework]'));
});

test('installScripts: copies testProject.ctl into scripts/ and keeps it up to date', () => {
    const dir = makeTempDir();
    try {
        const target = installScripts(dir);

        assert.equal(target, path.join(dir, 'scripts', TEST_PROJECT_SCRIPT));
        const original = fs.readFileSync(target, 'utf8');
        assert.match(original, /ETM\.WinCCOA\.TestFramework\.project/);

        fs.writeFileSync(target, 'outdated');
        installScripts(dir);
        assert.equal(fs.readFileSync(target, 'utf8'), original);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('toScriptArgument: shortens to the part below scripts/', () => {
    assert.equal(
        toScriptArgument('C:\\ws\\Test\\sub_a\\scripts\\tests\\libs\\classes\\a\\A.ctl'),
        'tests/libs/classes/a/A.ctl',
    );
    assert.equal(toScriptArgument('/p/scripts/foo.ctl'), 'foo.ctl');
    assert.equal(toScriptArgument('tests/x.ctl'), 'tests/x.ctl');
});

test('versions: compare numerically and refuse versions without the TestFramework classes', () => {
    assert.ok(compareVersions('3.22', '3.21') > 0);
    assert.ok(compareVersions('3.9', '3.10') < 0);
    assert.equal(compareVersions('3.21', '3.21'), 0);
    assert.throws(() => resolveVersion('3.20'), /not supported/);
    assert.equal(resolveVersion('3.22'), '3.22');
});
