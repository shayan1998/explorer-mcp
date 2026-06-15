import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { guardPath } from "../utils/path-guard.js";

export const GetMetadataSchema = z.object({
  path: z.string().describe("Path to the file or directory"),
});

export type GetMetadataInput = z.infer<typeof GetMetadataSchema>;

export interface FileMetadata {
  path: string;
  name: string;
  extension: string;
  isFile: boolean;
  isDirectory: boolean;
  isSymlink: boolean;
  size: number;
  createdAt: string;
  modifiedAt: string;
  accessedAt: string;
  permissions: string;
}

export async function getMetadataHandler(input: GetMetadataInput): Promise<FileMetadata> {
  const safePath = guardPath(input.path);
  const stat = await fs.stat(safePath);
  const lstat = await fs.lstat(safePath);

  const octal = (stat.mode & 0o777).toString(8).padStart(3, "0");

  return {
    path: safePath,
    name: path.basename(safePath),
    extension: path.extname(safePath),
    isFile: stat.isFile(),
    isDirectory: stat.isDirectory(),
    isSymlink: lstat.isSymbolicLink(),
    size: stat.size,
    createdAt: stat.birthtime.toISOString(),
    modifiedAt: stat.mtime.toISOString(),
    accessedAt: stat.atime.toISOString(),
    permissions: `0${octal}`,
  };
}
