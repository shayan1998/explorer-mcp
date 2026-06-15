import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { guardPath } from "../utils/path-guard.js";

export const ListFilesSchema = z.object({
  path: z.string().describe("Directory path to list"),
  recursive: z.boolean().optional().default(false).describe("List files recursively"),
});

export type ListFilesInput = z.infer<typeof ListFilesSchema>;

export interface FileEntry {
  name: string;
  path: string;
  type: "file" | "directory" | "symlink" | "other";
  size?: number;
}

async function walkDir(dirPath: string, recursive: boolean): Promise<FileEntry[]> {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  const results: FileEntry[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    let size: number | undefined;

    if (entry.isFile()) {
      try {
        const stat = await fs.stat(fullPath);
        size = stat.size;
      } catch {
        // ignore stat errors for individual files
      }
    }

    results.push({
      name: entry.name,
      path: fullPath,
      type: entry.isFile() ? "file" : entry.isDirectory() ? "directory" : entry.isSymbolicLink() ? "symlink" : "other",
      size,
    });

    if (recursive && entry.isDirectory()) {
      try {
        const children = await walkDir(fullPath, true);
        results.push(...children);
      } catch {
        // skip directories we can't read
      }
    }
  }

  return results;
}

export async function listFilesHandler(input: ListFilesInput): Promise<FileEntry[]> {
  const safePath = guardPath(input.path);
  return walkDir(safePath, input.recursive ?? false);
}
