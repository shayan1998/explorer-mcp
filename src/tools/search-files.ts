import fs from "node:fs/promises";
import path from "node:path";
import readline from "node:readline";
import { createReadStream } from "node:fs";
import { z } from "zod";
import { guardPath } from "../utils/path-guard.js";

export const SearchFilesSchema = z.object({
  root: z.string().describe("Root directory to search from"),
  query: z.string().describe("Search term (filename substring or content string)"),
  type: z.enum(["name", "content"]).default("name").describe("Search by filename or file content"),
  maxResults: z.number().optional().default(50).describe("Maximum number of results to return"),
});

export type SearchFilesInput = z.infer<typeof SearchFilesSchema>;

export interface SearchResult {
  path: string;
  matchType: "name" | "content";
  lineNumber?: number;
  lineContent?: string;
}

async function searchByName(
  dir: string,
  query: string,
  results: SearchResult[],
  max: number
): Promise<void> {
  if (results.length >= max) return;

  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (results.length >= max) break;
    const fullPath = path.join(dir, entry.name);

    if (entry.name.toLowerCase().includes(query.toLowerCase())) {
      results.push({ path: fullPath, matchType: "name" });
    }

    if (entry.isDirectory()) {
      await searchByName(fullPath, query, results, max);
    }
  }
}

async function searchByContent(
  dir: string,
  query: string,
  results: SearchResult[],
  max: number
): Promise<void> {
  if (results.length >= max) return;

  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (results.length >= max) break;
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      await searchByContent(fullPath, query, results, max);
    } else if (entry.isFile()) {
      try {
        const rl = readline.createInterface({
          input: createReadStream(fullPath, { encoding: "utf-8" }),
          crlfDelay: Infinity,
        });

        let lineNumber = 0;
        let found = false;

        for await (const line of rl) {
          lineNumber++;
          if (!found && line.includes(query)) {
            results.push({
              path: fullPath,
              matchType: "content",
              lineNumber,
              lineContent: line.trim().slice(0, 200),
            });
            found = true;
            if (results.length >= max) break;
          }
        }
      } catch {
        // skip files we can't read (binary, permission errors, etc.)
      }
    }
  }
}

export async function searchFilesHandler(input: SearchFilesInput): Promise<SearchResult[]> {
  const safeRoot = guardPath(input.root);
  const results: SearchResult[] = [];
  const max = input.maxResults ?? 50;

  if (input.type === "name") {
    await searchByName(safeRoot, input.query, results, max);
  } else {
    await searchByContent(safeRoot, input.query, results, max);
  }

  return results;
}
