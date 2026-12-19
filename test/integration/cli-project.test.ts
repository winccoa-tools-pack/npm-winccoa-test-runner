import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const repoRoot = path.resolve(__dirname, '..', '..');

function runCli(args: string[]) {
    const distCli = path.join(repoRoot, 'dist', 'cjs', 'cli.js');
    const srcCli = path.join(repoRoot, 'src', 'cli.ts');
    const nodeArgs = fs.existsSync(distCli)
        ? [distCli, ...args]
        : ['--import', 'tsx', srcCli, ...args];

    return spawnSync(process.execPath, nodeArgs, { cwd: repoRoot, encoding: 'utf8' });
}

test('CLI: "init" creates a structure that "validate" accepts', () => {
    const base = fs.mkdtempSync(path.join(os.tmpdir(), 'winccoa-test-runner-'));
    const root = path.join(base, 'WinCC_OA_Test');
    try {
        const init = runCli(['init', root, '--suite', 'cli']);
        assert.equal(init.status, 0, init.stderr);
        assert.match(init.stdout, /created\s+TestSuites\/suite_cli\/testSuite\.config/);

        const validate = runCli(['validate', root]);
        assert.equal(validate.status, 0, validate.stdout + validate.stderr);
        assert.match(validate.stdout, /no issues found/);

        const again = runCli(['init', root, '--suite', 'cli']);
        assert.equal(again.status, 0);
        assert.match(again.stdout, /kept\s+general\.config/);
    } finally {
        fs.rmSync(base, { recursive: true, force: true });
    }
});

test('CLI: "validate" fails for an invalid config', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'winccoa-test-runner-'));
    try {
        const file = path.join(dir, 'testProj.bad.config');
        fs.writeFileSync(file, JSON.stringify({ FILE_VERSION: '1.0' }));

        const result = runCli(['validate', file]);

        assert.equal(result.status, 1);
        assert.match(result.stdout, /WARNING:/);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('CLI: "init" rejects an invalid suite name', () => {
    const result = runCli(['init', path.join(os.tmpdir(), 'never-created'), '--suite', 'a-b']);

    assert.equal(result.status, 1);
    assert.match(result.stderr, /Invalid suite name/);
});

test('CLI: "project --steps" rejects unknown steps', () => {
    const result = runCli(['project', '--config', 'x.config', '--steps', 'launch']);

    assert.equal(result.status, 2);
    assert.match(result.stderr, /Unknown step: launch/);
});
