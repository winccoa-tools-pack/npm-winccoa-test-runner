/**
 * Validation of TestFramework config files
 *
 * Uses the JSON schemas of `@winccoa-tools-pack/npm-winccoa-test-framework-config-file-formatter`
 * (`testSuite*.config`, `testProj.*.config`, `testRuns.config`, `general.config`, `users.config`).
 * The schemas were verified for WinCC OA 3.21 and 3.22, other versions can differ slightly.
 */

import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { SCHEMA_VERIFIED_VERSIONS } from './oa-install.js';

export interface ValidateConfigOptions {
    /** WinCC OA version the configs are meant for. Only used to warn about unverified versions. */
    version?: string;

    /** File filter used when a path is a directory (default of the validator: `testSuite*.config`). */
    filter?: string;

    /** `squish` makes NAME and TEST_PROJECTS optional in `testSuite` configs. */
    profile?: 'ctrltf' | 'squish';

    /** Overlay schemas with own rules. */
    extend?: string[];

    reportFormat?: 'sarif' | 'gitlab';
    reportFile?: string;

    /** Base folder of the paths in the report. Checked files must be inside (default: cwd). */
    reportRoot?: string;
}

export interface ValidateConfigResult {
    valid: boolean;
    exitCode: number;

    /** One entry per `WARNING:` line of the validator. */
    issues: string[];

    /** Notes that do not make the result invalid, for example an unverified WinCC OA version. */
    notes: string[];

    output: string;
}

/**
 * Path of the validator executable of the installed formatter package.
 */
export function getValidatorBin(): string {
    return require.resolve('@winccoa-tools-pack/npm-winccoa-test-framework-config-file-formatter/bin/winccoa-tf-config-format.js');
}

/**
 * Validate TestFramework config files or folders against the bundled JSON schemas.
 */
export async function validateConfigs(
    paths: string[],
    options: ValidateConfigOptions = {},
): Promise<ValidateConfigResult> {
    const missing = paths.filter((p) => !fs.existsSync(p));
    if (paths.length === 0 || missing.length > 0) {
        throw new Error(
            paths.length === 0 ? 'No path to validate' : `Path not found: ${missing.join(', ')}`,
        );
    }

    const args = [getValidatorBin(), '--validate'];
    if (options.filter) {
        args.push('--filter', options.filter);
    }
    if (options.profile) {
        args.push('--profile', options.profile);
    }
    for (const overlay of options.extend ?? []) {
        args.push('--extend', overlay);
    }
    if (options.reportFormat && options.reportFile) {
        args.push('--report-format', options.reportFormat, '--report-file', options.reportFile);
        if (options.reportRoot) {
            args.push('--report-root', options.reportRoot);
        }
    }
    args.push(...paths.map((p) => path.resolve(p)));

    const { exitCode, output } = await new Promise<{ exitCode: number; output: string }>(
        (resolve, reject) => {
            const child = spawn(process.execPath, args, { windowsHide: true });
            let collected = '';
            child.stdout.on('data', (chunk) => (collected += chunk));
            child.stderr.on('data', (chunk) => (collected += chunk));
            child.once('error', reject);
            child.once('close', (code) => resolve({ exitCode: code ?? -1, output: collected }));
        },
    );

    const notes: string[] = [];
    if (options.version && !SCHEMA_VERIFIED_VERSIONS.includes(options.version)) {
        notes.push(
            `The schemas were verified for WinCC OA ${SCHEMA_VERIFIED_VERSIONS.join(' and ')}, ` +
                `configs of ${options.version} can differ`,
        );
    }

    return {
        valid: exitCode === 0,
        exitCode,
        issues: output
            .split(/\r?\n/)
            .filter((line) => line.startsWith('WARNING:'))
            .map((line) => line.slice('WARNING:'.length).trim()),
        notes,
        output,
    };
}
