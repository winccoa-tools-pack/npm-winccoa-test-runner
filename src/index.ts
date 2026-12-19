/**
 * WinCC OA Test Runner
 *
 * Headless test execution API and CLI for WinCC OA OaTest framework.
 * Provides test discovery, execution, and result parsing capabilities.
 */

// Export all types
export * from './types/index.js';

// Export discovery API
export {
    discoverTests,
    parseSingleTestFile,
    isTestFile,
    getDiscoveryStats,
} from './api/discovery.js';

// Export execution API
export { executeTest, executeMultipleTests, executeTestFiles } from './api/executor.js';

// Export parsing API
export { parseTestResults, parseJsonResults, findResultFiles } from './api/parsers/index.js';

// Export test project life cycle API (needs WinCC OA 3.21+)
export {
    runTestProjectSteps,
    parseSteps,
    findTestRoot,
    splitSteps,
    buildScriptArgs,
    TEST_PROJECT_STEPS,
    DEFAULT_TEST_PROJECT_STEPS,
} from './api/test-project.js';
export type { TestProjectOptions, TestProjectResult, TestProjectStep } from './api/test-project.js';
export {
    ensureHostProject,
    removeHostProject,
    installScripts,
    renderHostConfig,
    getDefaultHostDir,
    TEST_PROJECT_SCRIPT,
} from './api/host-project.js';
export type { HostProject, HostProjectOptions } from './api/host-project.js';
export { makeProgsHeadless, makeProjectHeadless } from './api/project-config.js';
export {
    listSupportedVersions,
    resolveVersion,
    MIN_TEST_PROJECT_VERSION,
    SCHEMA_VERIFIED_VERSIONS,
} from './api/oa-install.js';

// Export config validation and scaffold API
export { validateConfigs, getValidatorBin } from './api/config-validation.js';
export type { ValidateConfigOptions, ValidateConfigResult } from './api/config-validation.js';
export { scaffoldTestStructure, renderTestStructure } from './api/scaffold.js';
export type { ScaffoldOptions, ScaffoldResult } from './api/scaffold.js';

// Export logger (the library is silent unless a sink is registered)
export { setLogger } from './utils/logger.js';
export type { LogSink } from './utils/logger.js';

// Export formatters
export * from './formatters/index.js';

// TODO: Export high-level test runner
// export { createTestRunner } from './api/test-runner.js';
