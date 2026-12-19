/**
 * Installed WinCC OA versions and the paths needed for the test framework.
 */

import * as fs from 'fs';
import * as path from 'path';
import {
    getAvailableWinCCOAVersions,
    getWinCCOAInstallationPathByVersion,
} from '@winccoa-tools-pack/npm-winccoa-core';

/**
 * First WinCC OA version that ships the TestFramework classes required by `testProject.ctl`.
 */
export const MIN_TEST_PROJECT_VERSION = '3.21';

/**
 * Versions the bundled config schemas were verified against.
 * Configs of other versions can differ slightly.
 */
export const SCHEMA_VERIFIED_VERSIONS = ['3.21', '3.22'];

export function compareVersions(a: string, b: string): number {
    const left = a.split('.').map(Number);
    const right = b.split('.').map(Number);
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
        const diff = (left[i] ?? 0) - (right[i] ?? 0);
        if (diff !== 0) {
            return diff;
        }
    }
    return 0;
}

/**
 * Installed versions that can run `testProject.ctl`, highest first.
 */
export function listSupportedVersions(): string[] {
    return getAvailableWinCCOAVersions()
        .filter((version) => compareVersions(version, MIN_TEST_PROJECT_VERSION) >= 0)
        .sort((a, b) => compareVersions(b, a));
}

/**
 * Use the requested version, or the highest installed one that is supported.
 */
export function resolveVersion(requested?: string): string {
    if (requested) {
        if (compareVersions(requested, MIN_TEST_PROJECT_VERSION) < 0) {
            throw new Error(
                `WinCC OA ${requested} is not supported, the test project script needs ${MIN_TEST_PROJECT_VERSION} or newer`,
            );
        }
        return requested;
    }

    const [highest] = listSupportedVersions();
    if (!highest) {
        throw new Error(
            `No WinCC OA ${MIN_TEST_PROJECT_VERSION}+ installation found. Install it or pass the version explicitly`,
        );
    }
    return highest;
}

export function getInstallPath(version: string): string {
    const installPath = getWinCCOAInstallationPathByVersion(version);
    if (!installPath || !fs.existsSync(installPath)) {
        throw new Error(`WinCC OA ${version} is not installed`);
    }
    return path.resolve(installPath);
}

/**
 * Folder of the TestFramework sub-project of an installation.
 */
export function getTestFrameworkPath(version: string): string {
    const testFramework = path.join(getInstallPath(version), `TestFramework_${version}`);
    if (!fs.existsSync(testFramework)) {
        throw new Error(`TestFramework sub-project not found: ${testFramework}`);
    }
    return testFramework;
}
