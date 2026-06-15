import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { listFilesHandler, ListFilesSchema } from "./tools/list-files.js";
import { readFileHandler, ReadFileSchema } from "./tools/read-file.js";
import { searchFilesHandler, SearchFilesSchema } from "./tools/search-files.js";
import { getMetadataHandler, GetMetadataSchema } from "./tools/get-metadata.js";
import { ALLOWED_ROOT } from "./utils/path-guard.js";

const server = new McpServer({
  name: "explorer-mcp",
  version: "1.0.0",
});

server.tool(
  "list_files",
  "List files and directories at a given path. Optionally recursive.",
  ListFilesSchema.shape,
  async (input) => {
    const entries = await listFilesHandler(input);
    return {
      content: [{ type: "text", text: JSON.stringify(entries, null, 2) }],
    };
  }
);

server.tool(
  "read_file",
  "Read the text content of a file. Limited to 1 MB.",
  ReadFileSchema.shape,
  async (input) => {
    const result = await readFileHandler(input);
    const header = result.truncated ? `[Truncated to 1MB of ${result.size} bytes]\n\n` : "";
    return {
      content: [{ type: "text", text: header + result.content }],
    };
  }
);

server.tool(
  "search_files",
  "Search for files by name or content within a directory.",
  SearchFilesSchema.shape,
  async (input) => {
    const results = await searchFilesHandler(input);
    return {
      content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
    };
  }
);

server.tool(
  "get_metadata",
  "Get file or directory metadata: size, dates, permissions, type.",
  GetMetadataSchema.shape,
  async (input) => {
    const meta = await getMetadataHandler(input);
    return {
      content: [{ type: "text", text: JSON.stringify(meta, null, 2) }],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write(`explorer-mcp started. Allowed root: ${ALLOWED_ROOT}\n`);
}

main().catch((err) => {
  process.stderr.write(`Fatal: ${err}\n`);
  process.exit(1);
});
