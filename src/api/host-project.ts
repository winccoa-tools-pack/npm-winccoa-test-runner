/**
 * Host project
 *
 * `WCCOActrl` only runs inside a registered project, and the TestFramework classes used by
 * `testProject.ctl` are only found when the TestFramework sub-project is part of that project.
 * The host project is a minimal project that provides exactly that, so the user does not need
 * to create and register one by hand.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { PmonComponent, getRegisteredProjects } from '@winccoa-tools-pack/npm-winccoa-core';
import { log } from '../utils/logger.js';
import { getResourcePath } from '../utils/package-root.js';
import { runProcess } from '../utils/process.js';
import { findRegisteredProject } from '../utils/registry.js';
import { getInstallPath, getTestFrameworkPath, resolveVersion } from './oa-install.js';

/** Name of the script that drives the test project life cycle. */
export const TEST_PROJECT_SCRIPT = 'testProject.ctl';

const REGISTER_TIMEOUT_MS = 30000;
const REGISTER_POLL_MS = 200;

export interface HostProjectOptions {
    /** WinCC OA version, default is the highest supported installed version. */
    version?: string;

    /** Root of the test structure (`WinCC_OA_Test`), stored as `[testFramework] installPath`. */
    testRoot?: string;

    /** Use this registered project instead of creating one. It must contain the TestFramework. */
    hostProject?: string;

    /** Folder of the created host project. */
    hostDir?: string;
}

export interface HostProject {
    /** Registered project name for `-proj`. */
    name: string;

    /** Project folder. */
    dir: string;

    version: string;

    /** `true` when the project was registered by this call. */
    created: boolean;
}

function toConfigPath(value: string): string {
    return value.replace(/\\/g, '/').replace(/\/+$/, '');
}

/**
 * Folder where host projects live when no test root is known.
 */
export function getDefaultHostRoot(): string {
    return process.env.WINCCOA_TEST_RUNNER_HOME ?? path.join(os.homedir(), '.winccoa-test-runner');
}

/**
 * Default folder of the host project of a version.
 */
export function getDefaultHostDir(version: string, testRoot?: string): string {
    const base = testRoot ? path.join(testRoot, 'Projects') : getDefaultHostRoot();
    return path.join(base, `TfRunnerHost_${version}`);
}

/**
 * Content of the `config/config` file of a host project.
 */
export function renderHostConfig(options: {
    installPath: string;
    testFrameworkPath: string;
    hostDir: string;
    version: string;
    testRoot?: string;
}): string {
    const lines = [
        '[general]',
        `pvss_path = "${toConfigPath(options.installPath)}"`,
        `proj_path = "${toConfigPath(options.testFrameworkPath)}"`,
        `proj_path = "${toConfigPath(options.hostDir)}"`,
        `proj_version = "${options.version}"`,
        'langs = "en_US.utf8"',
        'pmonPort = 5999',
    ];

    if (options.testRoot) {
        lines.push('[testFramework]', `installPath = "${toConfigPath(options.testRoot)}"`);
    }

    return lines.join('\n') + '\n';
}

function writeIfChanged(file: string, content: string): void {
    if (fs.existsSync(file) && fs.readFileSync(file, 'utf-8') === content) {
        return;
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, 'utf-8');
}

/**
 * Copy the bundled scripts into the `scripts/` folder of the project.
 * WCCOActrl only finds scripts in the script folders of the project, not by absolute path.
 */
export function installScripts(projectDir: string): string {
    const source = getResourcePath('ctrl', TEST_PROJECT_SCRIPT);
    const target = path.join(projectDir, 'scripts', TEST_PROJECT_SCRIPT);
    writeIfChanged(target, fs.readFileSync(source, 'utf-8'));
    return target;
}

async function registerProject(configFile: string, version: string): Promise<void> {
    const pmon = new PmonComponent();
    pmon.setVersion(version);
    const executable = pmon.getPath();
    if (!executable) {
        throw new Error(`WinCC OA ${version} process monitor (pmon) not found`);
    }

    // pmon reports its status in the exit code, registration is verified through the registry
    const exitCode = await runProcess(
        executable,
        ['-config', configFile, '-log', '+stderr', '-autofreg', '-status'],
        { timeout: REGISTER_TIMEOUT_MS },
    );
    log(`pmon registration finished with exit code ${exitCode}`);
}

async function waitUntilRegistered(dir: string): Promise<string> {
    const deadline = Date.now() + REGISTER_TIMEOUT_MS;
    do {
        const project = await findRegisteredProject(dir);
        if (project) {
            return project.getId();
        }
        await new Promise((resolve) => setTimeout(resolve, REGISTER_POLL_MS));
    } while (Date.now() < deadline);

    throw new Error(`Project ${dir} is not registered after ${REGISTER_TIMEOUT_MS} ms`);
}

async function waitUntilUnregistered(dir: string): Promise<void> {
    const deadline = Date.now() + REGISTER_TIMEOUT_MS;
    while ((await findRegisteredProject(dir)) && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, REGISTER_POLL_MS));
    }
}

/**
 * Make sure a registered host project exists and contains the bundled scripts.
 */
export async function ensureHostProject(options: HostProjectOptions = {}): Promise<HostProject> {
    const version = resolveVersion(options.version);

    if (options.hostProject) {
        const registered = (await getRegisteredProjects()).find(
            (project) => project.getId() === options.hostProject,
        );
        if (!registered) {
            throw new Error(`Host project ${options.hostProject} is not registered`);
        }
        installScripts(registered.getDir());
        return {
            name: registered.getId(),
            dir: registered.getDir(),
            version: registered.getVersion() ?? version,
            created: false,
        };
    }

    const dir = path.resolve(options.hostDir ?? getDefaultHostDir(version, options.testRoot));
    const configFile = path.join(dir, 'config', 'config');
    const testRoot = options.testRoot ? path.resolve(options.testRoot) : undefined;

    writeIfChanged(
        configFile,
        renderHostConfig({
            installPath: getInstallPath(version),
            testFrameworkPath: getTestFrameworkPath(version),
            hostDir: dir,
            version,
            testRoot,
        }),
    );
    fs.mkdirSync(path.join(dir, 'log'), { recursive: true });

    let created = false;
    if (!(await findRegisteredProject(dir))) {
        log(`Registering host project ${dir}`);
        await registerProject(configFile, version);
        created = true;
    }

    const name = await waitUntilRegistered(dir);
    installScripts(dir);

    return { name, dir, version, created };
}

/**
 * Unregister the host project and delete its folder.
 *
 * @returns `false` when no host project existed
 */
export async function removeHostProject(options: HostProjectOptions = {}): Promise<boolean> {
    const version = resolveVersion(options.version);
    const dir = path.resolve(options.hostDir ?? getDefaultHostDir(version, options.testRoot));

    const project = await findRegisteredProject(dir);
    if (project) {
        const pmon = new PmonComponent();
        pmon.setVersion(version);
        await pmon.unregisterProject(project.getId());
        await waitUntilUnregistered(dir);
    }

    const existed = fs.existsSync(dir);
    fs.rmSync(dir, { recursive: true, force: true });
    return existed || project !== undefined;
}
