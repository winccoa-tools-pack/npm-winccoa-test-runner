/**
 * Locates the root folder of this package, where the bundled `resources/` live.
 * Works from `src/` (tests) as well as from `dist/cjs` and `dist/esm`.
 */

import * as fs from 'fs';
import * as path from 'path';

const PACKAGE_NAME = '@winccoa-tools-pack/npm-winccoa-test-runner';

let cachedRoot: string | undefined;

export function getPackageRoot(): string {
    if (cachedRoot) {
        return cachedRoot;
    }

    let dir = __dirname;
    for (;;) {
        const manifest = path.join(dir, 'package.json');
        if (fs.existsSync(manifest)) {
            const name = (JSON.parse(fs.readFileSync(manifest, 'utf-8')) as { name?: string }).name;
            if (name === PACKAGE_NAME) {
                cachedRoot = dir;
                return dir;
            }
        }

        const parent = path.dirname(dir);
        if (parent === dir) {
            throw new Error(`Cannot locate the root of ${PACKAGE_NAME}`);
        }
        dir = parent;
    }
}

export function getResourcePath(...segments: string[]): string {
    return path.join(getPackageRoot(), 'resources', ...segments);
}
