import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { makeProgsHeadless, makeProjectHeadless } from '../../src/api/project-config.js';
import { splitSteps } from '../../src/api/test-project.js';

const PROGS = [
    'version 1',
    '',
    'auth "" ""',
    '#Manager         | Start  | SecKill | Restart# | ResetMin | Options',
    'WCCILpmon        | manual |      30 |        3 |        1 |',
    'WCCILevent       | always |      30 |        3 |        1 |',
    'WCCOActrl        | always |      30 |        3 |        1 |-num 1 -f pvss_scripts.lst',
    'WCCOAui          | once   |      30 |        3 |        1 |-m gedi',
    'WCCOAui          | always |      30 |        3 |        1 |-m para',
    'WCCOAui          | always |      30 |        3 |        1 |-m gedi -user root:',
    'WCCOAui          | always |      30 |        3 |        1 |-m gedi -n',
    'WCCOAui          | always |      30 |        3 |        1 |-p panels/main.pnl',
    'WCCOAui          | manual |      30 |        3 |        1 |-m gedi',
    '',
].join('\n');

test('makeProgsHeadless: gedi and para without login option start manually', () => {
    const { content, changed } = makeProgsHeadless(PROGS);

    assert.deepEqual(changed, ['-m gedi', '-m para']);
    const lines = content.split('\n');
    assert.equal(lines[7], 'WCCOAui          | manual |      30 |        3 |        1 |-m gedi');
    assert.equal(lines[8], 'WCCOAui          | manual |      30 |        3 |        1 |-m para');
    assert.equal(lines.length, PROGS.split('\n').length);
});

test('makeProgsHeadless: keeps managers with login, without connection, other managers and CRLF', () => {
    const crlf = PROGS.replace(/\n/g, '\r\n');
    const { content } = makeProgsHeadless(crlf);

    const original = crlf.split('\r\n');
    const lines = content.split('\r\n');
    for (const index of [4, 5, 6, 9, 10, 11, 12]) {
        assert.equal(lines[index], original[index], `line ${index + 1}`);
    }
    assert.ok(lines[7].includes('| manual |'));
    assert.ok(!content.replace(/\r\n/g, '').includes('\r'));
});

test('makeProgsHeadless: nothing to change is reported as empty', () => {
    const { content, changed } = makeProgsHeadless('WCCILevent | always | 30 | 3 | 1 |\n');

    assert.deepEqual(changed, []);
    assert.equal(content, 'WCCILevent | always | 30 | 3 | 1 |\n');
});

test('makeProjectHeadless: patches config/progs once and ignores projects without it', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'winccoa-test-runner-'));
    try {
        assert.deepEqual(makeProjectHeadless(dir), []);

        fs.mkdirSync(path.join(dir, 'config'));
        fs.writeFileSync(path.join(dir, 'config', 'progs'), PROGS);

        assert.deepEqual(makeProjectHeadless(dir), ['-m gedi', '-m para']);
        assert.deepEqual(makeProjectHeadless(dir), []);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('splitSteps: splits after create only when the project is started afterwards', () => {
    assert.deepEqual(splitSteps(['create', 'start', 'startTestManagers']), [
        ['create'],
        ['start', 'startTestManagers'],
    ]);
    assert.deepEqual(splitSteps(['create']), [['create']]);
    assert.deepEqual(splitSteps(['start', 'stop']), [['start', 'stop']]);
    assert.deepEqual(splitSteps(['create', 'stop', 'delete']), [['create', 'stop', 'delete']]);
    assert.deepEqual(splitSteps(['create', 'start'], false), [['create', 'start']]);
});
