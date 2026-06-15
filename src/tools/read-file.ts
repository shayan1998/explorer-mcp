import fs from "node:fs/promises";
import { z } from "zod";
import { guardPath } from "../utils/path-guard.js";

const MAX_BYTES = 1024 * 1024; // 1 MB

export const ReadFileSchema = z.object({
  path: z.string().describe("Path to the file to read"),
});

export type ReadFileInput = z.infer<typeof ReadFileSchema>;

export interface ReadFileResult {
  path: string;
  content: string;
  size: number;
  truncated: boolean;
}

export async function readFileHandler(input: ReadFileInput): Promise<ReadFileResult> {
  const safePath = guardPath(input.path);
  const stat = await fs.stat(safePath);

  if (!stat.isFile()) {
    throw new Error(`"${safePath}" is not a file`);
  }

  if (stat.size > MAX_BYTES) {
    const fd = await fs.open(safePath, "r");
    const buffer = Buffer.alloc(MAX_BYTES);
    await fd.read(buffer, 0, MAX_BYTES, 0);
    await fd.close();
    return {
      path: safePath,
      content: buffer.toString("utf-8"),
      size: stat.size,
      truncated: true,
    };
  }

  const content = await fs.readFile(safePath, "utf-8");
  return {
    path: safePath,
    content,
    size: stat.size,
    truncated: false,
  };
}
