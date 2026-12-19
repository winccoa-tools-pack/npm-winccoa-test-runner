/**
 * Test project life cycle
 *
 * Runs the bundled `testProject.ctl` (needs WinCC OA 3.21+) to create, start, test and delete
 * the project of a TestFramework test suite step by step, without the full TestFramework run.
 */

import * as fs from 'fs';
import * as path from 'path';
import { CtrlComponent } from '@winccoa-tools-pack/npm-winccoa-core/types/components/implementations/CtrlComponent';
import { getRegisteredProjects } from '@winccoa-tools-pack/npm-winccoa-core';
import { errorMessage, log } from '../utils/logger.js';
import { runProcess } from '../utils/process.js';
import { TEST_PROJECT_SCRIPT, ensureHostProject, HostProject } from './host-project.js';
import { makeProjectHeadless } from './project-config.js';

export const TEST_PROJECT_STEPS = [
    'create',
    'start',
    'startTestManagers',
    'stop',
    'delete',
    'cleanUpAfterTest',
] as const;

export type TestProjectStep = (typeof TEST_PROJECT_STEPS)[number];

/** Steps of `testProject.ctl` when none are given. */
export const DEFAULT_TEST_PROJECT_STEPS: TestProjectStep[] = [
    'create',
    'start',
    'startTestManagers',
];

// Exit codes of testProject.ctl
const FAILED_STEP_BY_EXIT_CODE: Record<number, TestProjectStep> = {
    1: 'create',
    2: 'start',
    3: 'startTestManagers',
    4: 'stop',
    5: 'delete',
};

const DEFAULT_TIMEOUT_MS = 30 * 60 * 1000;

export interface TestProjectOptions {
    /** Path of the `testProj.<id>.config` file of the test suite. */
    configPath: string;

    /** Steps in the order they are executed. */
    steps?: TestProjectStep[];

    /** WinCC OA version, default is the highest supported installed version. */
    version?: string;

    /** Registered project that runs the script. Default: an automatically created host project. */
    hostProject?: string;

    /** Folder of the automatically created host project. */
    hostDir?: string;

    /** Root of the test structure. Default: derived from `configPath`. */
    testRoot?: string;

    /** Seconds the project may take to start (script default: 60). */
    autoStartTimeout?: number;

    /**
     * Set UI managers that ask for a login (GEDI, Para) to manual start before the project is
     * started, otherwise the project never reports the state started (default: true).
     */
    headless?: boolean;

    /** Timeout of the whole run in ms (default: 30 minutes). */
    timeout?: number;

    signal?: AbortSignal;
    env?: Record<string, string>;
}

export interface TestProjectResult {
    /** `null` when the run was aborted. */
    exitCode: number | null;
    success: boolean;

    /** Step that failed, if the script reported it. */
    failedStep?: TestProjectStep;

    steps: TestProjectStep[];
    hostProject: HostProject;

    /** File with the output of the last script run. */
    logFile: string;

    /** Files with the output of all script runs. */
    logFiles: string[];

    /** UI managers whose start mode was set to manual. */
    headlessManagers: string[];
}

/**
 * Find the root of the test structure (`WinCC_OA_Test`) above a config file.
 */
export function findTestRoot(configPath: string): string | undefined {
    let dir = path.dirname(path.resolve(configPath));
    for (;;) {
        if (fs.existsSync(path.join(dir, 'testRuns.config'))) {
            return dir;
        }
        const parent = path.dirname(dir);
        if (parent === dir) {
            return undefined;
        }
        dir = parent;
    }
}

/**
 * Check that all names are known steps.
 */
export function parseSteps(value: string | string[]): TestProjectStep[] {
    const names = (Array.isArray(value) ? value : value.split(',')).map((s) => s.trim());
    const unknown = names.filter(
        (name) => !(TEST_PROJECT_STEPS as readonly string[]).includes(name),
    );
    if (unknown.length > 0 || names.length === 0) {
        throw new Error(
            `Unknown step: ${unknown.join(', ') || '(none)'}. Valid steps: ${TEST_PROJECT_STEPS.join(', ')}`,
        );
    }
    return names as TestProjectStep[];
}

/**
 * Arguments of `WCCOActrl` for the script (without the manager path).
 */
export function buildScriptArgs(
    hostName: string,
    configPath: string,
    steps: TestProjectStep[],
    autoStartTimeout?: number,
): string[] {
    const args = [
        TEST_PROJECT_SCRIPT,
        configPath,
        '-proj',
        hostName,
        '-n',
        '-log',
        '+stderr',
        `-ETM.WinCCOA.TestFramework.project.steps=${steps.join(',')}`,
    ];
    if (autoStartTimeout !== undefined) {
        args.push(`-ETM.WinCCOA.TestFramework.project.autoStartTimeOut=${autoStartTimeout}`);
    }
    return args;
}

function startsProject(step: TestProjectStep): boolean {
    return step === 'start' || step === 'startTestManagers';
}

/**
 * Split the steps after `create` when the project is started later, so the project can be
 * prepared in between.
 */
export function splitSteps(steps: TestProjectStep[], headless = true): TestProjectStep[][] {
    const create = steps.indexOf('create');
    if (!headless || create < 0 || !steps.slice(create + 1).some(startsProject)) {
        return [steps];
    }
    return [steps.slice(0, create + 1), steps.slice(create + 1)];
}

/**
 * Folder of the test project created from a `testProj.<id>.config`.
 */
async function findTestProjectDir(
    configPath: string,
    version: string,
    testRoot?: string,
): Promise<string | undefined> {
    const id = /"ID"\s*:\s*"([^"]+)"/.exec(fs.readFileSync(configPath, 'utf-8'))?.[1];
    if (!id) {
        return undefined;
    }

    const projectId = `${id}_${version}`;
    for (const project of await getRegisteredProjects()) {
        try {
            if (project.getId() === projectId) {
                return project.getDir();
            }
        } catch {
            // entry without install directory
        }
    }

    const fallback = testRoot ? path.join(testRoot, 'Projects', 'Running', projectId) : undefined;
    return fallback && fs.existsSync(fallback) ? fallback : undefined;
}
/**
 * Run steps of the test project life cycle (create, start, startTestManagers, stop, delete).
 */
export async function runTestProjectSteps(options: TestProjectOptions): Promise<TestProjectResult> {
    const configPath = path.resolve(options.configPath);
    if (!fs.existsSync(configPath)) {
        throw new Error(`Test project config not found: ${configPath}`);
    }

    const steps = options.steps ?? DEFAULT_TEST_PROJECT_STEPS;
    const testRoot = options.testRoot ?? findTestRoot(configPath);

    const host = await ensureHostProject({
        version: options.version,
        testRoot,
        hostProject: options.hostProject,
        hostDir: options.hostDir,
    });

    const ctrl = new CtrlComponent();
    ctrl.setVersion(host.version);
    const executable = ctrl.getPath();
    if (!executable) {
        throw new Error(`WinCC OA control manager ${ctrl.getName()} not found`);
    }

    const logDir = path.join(host.dir, 'log');
    fs.mkdirSync(logDir, { recursive: true });

    const segments = splitSteps(steps, options.headless !== false);
    const logFiles: string[] = [];
    const headlessManagers: string[] = [];
    let exitCode: number | null = 0;

    for (const segment of segments) {
        if (options.headless !== false && segment.some(startsProject)) {
            const projectDir = await findTestProjectDir(configPath, host.version, testRoot);
            if (projectDir) {
                headlessManagers.push(...makeProjectHeadless(projectDir));
            }
        }

        const logFile = path.join(
            logDir,
            `testProject_${new Date().toISOString().replace(/[:.]/g, '-')}.log`,
        );
        logFiles.push(logFile);

        const args = buildScriptArgs(host.name, configPath, segment, options.autoStartTimeout);
        log(`Executing: ${executable} ${args.join(' ')}`);

        try {
            exitCode = await runProcess(executable, args, {
                timeout: options.timeout ?? DEFAULT_TIMEOUT_MS,
                signal: options.signal,
                env: options.env,
                logFile,
            });
        } catch (error) {
            log(`Execution error: ${errorMessage(error)}`);
            throw error;
        }

        if (exitCode !== 0) {
            break;
        }
    }

    return {
        exitCode,
        success: exitCode === 0,
        failedStep: exitCode === null ? undefined : FAILED_STEP_BY_EXIT_CODE[exitCode],
        steps,
        hostProject: host,
        logFile: logFiles[logFiles.length - 1],
        logFiles,
        headlessManagers,
    };
}
