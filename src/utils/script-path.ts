/**
 * `WCCOActrl` finds scripts only in the `scripts/` folders of the project and its sub-projects,
 * so an absolute path has to be shortened to the part below `scripts/`.
 */
export function toScriptArgument(scriptPath: string): string {
    const normalized = scriptPath.replace(/\\/g, '/');
    const marker = '/scripts/';
    const index = normalized.lastIndexOf(marker);
    return index >= 0 ? normalized.slice(index + marker.length) : scriptPath;
}
