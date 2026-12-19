import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderTestStructure, scaffoldTestStructure } from '../../src/api/scaffold.js';
import { validateConfigs } from '../../src/api/config-validation.js';

function makeTempDir(): string {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'winccoa-test-runner-'));
}

test('renderTestStructure: contains the configs of a runnable suite', () => {
    const { files, suiteId, testProjectConfig } = renderTestStructure('demo');

    assert.equal(suiteId, 'Demo');
    assert.equal(testProjectConfig, 'TestSuites/suite_demo/testProj.Demo.config');
    for (const expected of [
        'general.config',
        'testRuns.config',
        'TestSuites/suite_demo/testSuite.config',
        testProjectConfig,
        'TestSuites/suite_demo/sub_demo/scripts/tests/libs/classes/demo/Demo.ctl',
    ]) {
        assert.ok(files.has(expected), `missing ${expected}`);
    }

    const project = JSON.parse(files.get(testProjectConfig)!);
    assert.equal(project.ID, 'Demo');
    assert.deepEqual(project.SUB_PROJS, ['sub_demo']);
    assert.match(
        project.TEST_MANAGERS[0].MANAGER_OPTIONS,
        /^tests\/libs\/classes\/demo\/Demo\.ctl/,
    );
});

test('renderTestStructure: rejects names that are not usable as folder and project id', () => {
    for (const name of ['', '1abc', 'a b', '../x', 'a-b']) {
        assert.throws(() => renderTestStructure(name), /Invalid suite name/, name);
    }
});

test('scaffoldTestStructure: keeps existing files unless forced', () => {
    const dir = makeTempDir();
    try {
        const first = scaffoldTestStructure({ targetDir: dir });
        assert.ok(first.created.length > 0);
        assert.equal(first.skipped.length, 0);
        assert.ok(fs.existsSync(first.testProjectConfig));

        fs.writeFileSync(path.join(dir, 'general.config'), '{ "fileVersion": "9" }');
        const second = scaffoldTestStructure({ targetDir: dir });
        assert.equal(second.created.length, 0);
        assert.ok(second.skipped.includes('general.config'));
        assert.match(fs.readFileSync(path.join(dir, 'general.config'), 'utf8'), /"9"/);

        const forced = scaffoldTestStructure({ targetDir: dir, force: true });
        assert.ok(forced.created.includes('general.config'));
        assert.match(fs.readFileSync(path.join(dir, 'general.config'), 'utf8'), /1\.1/);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('scaffoldTestStructure: generated configs pass the schema validation', async () => {
    const dir = makeTempDir();
    try {
        scaffoldTestStructure({ targetDir: dir, suiteName: 'checked' });

        const result = await validateConfigs([dir], { filter: '*.config', version: '3.22' });

        assert.deepEqual(result.issues, []);
        assert.equal(result.valid, true, result.output);
        assert.deepEqual(result.notes, []);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});
