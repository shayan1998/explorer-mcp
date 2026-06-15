import path from "node:path";
import os from "node:os";

const ALLOWED_ROOT = process.env.ALLOWED_ROOT ?? os.homedir();

export function guardPath(inputPath: string): string {
  const resolved = path.resolve(inputPath);
  const allowedResolved = path.resolve(ALLOWED_ROOT);

  if (!resolved.startsWith(allowedResolved + path.sep) && resolved !== allowedResolved) {
    throw new Error(
      `Access denied: "${resolved}" is outside the allowed root "${allowedResolved}"`
    );
  }

  return resolved;
}

export { ALLOWED_ROOT };
