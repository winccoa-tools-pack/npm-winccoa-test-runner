/**
 * Lookup of registered WinCC OA projects.
 *
 * `getProjectByProjectPath` of the core throws when the registry contains an entry without
 * install directory, so the entries are checked one by one here.
 */

import * as path from 'path';
import { getRegisteredProjects } from '@winccoa-tools-pack/npm-winccoa-core';

type RegisteredProject = Awaited<ReturnType<typeof getRegisteredProjects>>[number];

function normalize(value: string): string {
    const unified = path.resolve(value).replace(/\\/g, '/').replace(/\/+$/, '');
    return process.platform === 'win32' ? unified.toLowerCase() : unified;
}

/**
 * Registered project that is located at `targetPath`, or that contains it when `exact` is `false`.
 * The innermost project wins.
 */
export async function findRegisteredProject(
    targetPath: string,
    options: { exact?: boolean } = {},
): Promise<RegisteredProject | undefined> {
    const target = normalize(targetPath);
    let best: { project: RegisteredProject; length: number } | undefined;

    for (const project of await getRegisteredProjects()) {
        let dir: string;
        try {
            dir = normalize(project.getDir());
        } catch {
            continue;
        }

        const matches = target === dir || (options.exact === false && target.startsWith(`${dir}/`));
        if (matches && (!best || dir.length > best.length)) {
            best = { project, length: dir.length };
        }
    }

    return best?.project;
}
