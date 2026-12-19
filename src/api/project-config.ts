/**
 * Headless test projects
 *
 * The default project template starts a UI manager (`-m gedi`) that asks for a login. Nobody
 * answers in a test project, so the manager never initializes and pmon never reports the
 * project as started. The start mode of such managers is set to `manual` in the `progs` file.
 */

import * as fs from 'fs';
import * as path from 'path';
import { log } from '../utils/logger.js';

// Manager | Start | SecKill | Restart# | ResetMin | Options
const PROGS_LINE = /^(\s*WCCOAui\s*\|\s*)(\w+)(\s*\|[^|]*\|[^|]*\|[^|]*\|)(.*)$/;

function promptsForLogin(options: string): boolean {
    const opens = /(^|\s)-m\s+(gedi|para)(\s|$)/.test(options);
    const hasUser = /(^|\s)-user\s/.test(options);
    const noConnection = /(^|\s)-n(\s|$)/.test(options);
    return opens && !hasUser && !noConnection;
}

/**
 * Set the start mode of UI managers that prompt for a login (`-m gedi`, `-m para`, without
 * `-user` and `-n`) to `manual`.
 *
 * @returns the new content and the changed manager lines
 */
export function makeProgsHeadless(content: string): { content: string; changed: string[] } {
    const changed: string[] = [];

    const lines = content.split('\n').map((line) => {
        const match = PROGS_LINE.exec(line.replace(/\r$/, ''));
        if (!match || match[2] === 'manual' || !promptsForLogin(match[4])) {
            return line;
        }

        changed.push(match[4].trim());
        const eol = line.endsWith('\r') ? '\r' : '';
        const rest = match[3].trimStart();
        const width = match[2].length + (match[3].length - rest.length);
        return `${match[1]}${'manual'.padEnd(Math.max(width, 7))}${rest}${match[4]}${eol}`;
    });

    return { content: lines.join('\n'), changed };
}

/**
 * Make the managers of a project headless in `config/progs`.
 *
 * @returns options of the changed managers, empty when nothing had to change
 */
export function makeProjectHeadless(projectDir: string): string[] {
    const progs = path.join(projectDir, 'config', 'progs');
    if (!fs.existsSync(progs)) {
        return [];
    }

    const { content, changed } = makeProgsHeadless(fs.readFileSync(progs, 'utf-8'));
    if (changed.length > 0) {
        fs.writeFileSync(progs, content, 'utf-8');
        log(`Start mode set to manual for UI manager: ${changed.join(', ')}`);
    }
    return changed;
}
