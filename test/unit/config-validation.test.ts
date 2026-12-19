import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { validateConfigs } from '../../src/api/config-validation.js';

function makeTempDir(): string {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'winccoa-test-runner-'));
}

test('validateConfigs: reports a testProj config without ID', async () => {
    const dir = makeTempDir();
    try {
        const file = path.join(dir, 'testProj.broken.config');
        fs.writeFileSync(file, JSON.stringify({ FILE_VERSION: '1.0', NAME: 'No id' }));

        const result = await validateConfigs([file]);

        assert.equal(result.valid, false);
        assert.equal(result.exitCode, 1);
        assert.ok(result.issues.length > 0, 'expected at least one issue');
        assert.match(result.issues.join('\n'), /ID/);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('validateConfigs: writes a SARIF report on request', async () => {
    const dir = makeTempDir();
    try {
        const file = path.join(dir, 'testProj.broken.config');
        const report = path.join(dir, 'report', 'result.sarif');
        fs.writeFileSync(file, JSON.stringify({ FILE_VERSION: '1.0', NAME: 'No id' }));

        await validateConfigs([file], {
            reportFormat: 'sarif',
            reportFile: report,
            reportRoot: dir,
        });

        const sarif = JSON.parse(fs.readFileSync(report, 'utf8'));
        assert.equal(sarif.version, '2.1.0');
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('validateConfigs: notes versions the schemas were not verified for', async () => {
    const dir = makeTempDir();
    try {
        const file = path.join(dir, 'general.config');
        fs.writeFileSync(file, '{ "fileVersion": "1.1" }');

        const result = await validateConfigs([file], { version: '3.20' });

        assert.equal(result.valid, true, result.output);
        assert.equal(result.notes.length, 1);
        assert.match(result.notes[0], /3\.21 and 3\.22/);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('validateConfigs: rejects missing and empty input', async () => {
    await assert.rejects(validateConfigs([]), /No path/);
    await assert.rejects(validateConfigs(['does-not-exist.config']), /not found/);
});
