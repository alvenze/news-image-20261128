// verify.mjs — local gate check for this entry, stdlib only.
//
// Checks entry.png (PNG magic, 1024x1024 from the IHDR chunk, at most
// 1 MiB) and proves main.ts is deterministic by running it twice into
// two throwaway output dirs and comparing the hashes.
//
//   node verify.mjs

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const poster = join(here, "entry.png");
const LIMIT = 1024 * 1024;

if (!existsSync(poster)) throw new Error("entry.png is missing");

const bytes = readFileSync(poster);
if (bytes.length > LIMIT) {
  throw new Error(`entry.png is ${bytes.length} bytes; the gate allows at most 1 MiB`);
}
if (bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
  throw new Error("entry.png is not a PNG (bad magic bytes)");
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png is ${width}x${height}; the gate allows at most 1024x1024`);
}

const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const runs = [];
for (let i = 0; i < 2; i++) {
  const dir = mkdtempSync(join(tmpdir(), "ni28-verify-"));
  try {
    execFileSync(process.execPath, [join(here, "main.ts")], {
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: dir },
      stdio: "pipe",
    });
    runs.push(sha(readFileSync(join(dir, "entry.png"))));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
if (runs[0] !== runs[1]) throw new Error("main.ts is not deterministic across two runs");
if (runs[0] !== sha(bytes)) throw new Error("main.ts output differs from the committed entry.png");

console.log(`ok: entry.png ${bytes.length} bytes, 1024x1024 PNG, sha256 ${sha(bytes).slice(0, 16)}…, main.ts deterministic 2x`);
