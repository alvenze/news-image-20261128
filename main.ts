// main.ts — entrypoint for "Sum up 28 November's world news in one image"
// (news-image-20261128).
//
// The poster itself is drawn ahead of time by render.mjs (words in
// content.json, engine: satori + resvg) and committed to this repo as
// entry.png. At grade time this program only hands that committed image
// over to the output directory the runner provides, byte for byte.
// Standard library only, no network, fully deterministic: the same repo
// always produces the same bytes.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const poster = join(repoRoot, "entry.png");

if (!existsSync(poster)) {
  throw new Error("entry.png is missing next to main.ts; commit the rendered poster first");
}

const size = statSync(poster).size;
const LIMIT = 1024 * 1024;
if (size === 0 || size > LIMIT) {
  throw new Error(`entry.png is ${size} bytes; the gate allows at most 1 MiB`);
}

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outputDir, { recursive: true });
const destination = join(outputDir, "entry.png");
copyFileSync(poster, destination);

console.log(`entry.png (${size} bytes) delivered to ${destination}`);
