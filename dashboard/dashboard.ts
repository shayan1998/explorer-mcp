import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listFilesHandler } from "../src/tools/list-files.js";
import { readFileHandler } from "../src/tools/read-file.js";
import { searchFilesHandler } from "../src/tools/search-files.js";
import { getMetadataHandler } from "../src/tools/get-metadata.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());
app.use(express.static(__dirname));

app.post("/api/list", async (req, res) => {
  try {
    const result = await listFilesHandler(req.body);
    res.json({ ok: true, result });
  } catch (err) {
    res.status(400).json({ ok: false, error: String(err) });
  }
});

app.post("/api/read", async (req, res) => {
  try {
    const result = await readFileHandler(req.body);
    res.json({ ok: true, result });
  } catch (err) {
    res.status(400).json({ ok: false, error: String(err) });
  }
});

app.post("/api/search", async (req, res) => {
  try {
    const result = await searchFilesHandler(req.body);
    res.json({ ok: true, result });
  } catch (err) {
    res.status(400).json({ ok: false, error: String(err) });
  }
});

app.post("/api/metadata", async (req, res) => {
  try {
    const result = await getMetadataHandler(req.body);
    res.json({ ok: true, result });
  } catch (err) {
    res.status(400).json({ ok: false, error: String(err) });
  }
});

const PORT = 3333;
app.listen(PORT, () => {
  console.log(`Dashboard running at http://localhost:${PORT}`);
});
