// render.mjs — draws entry.png (1024x1024) from content.json.
//
// Cream broadsheet: black dateline band, Playfair date masthead, red
// subtitle, region strip, hero panel with two side panels, stat band,
// four numbered mini-cards, a wide strip, a UTC timeline, ALSO ON briefs,
// a DATE CHECK box and a sources footer. Engine: satori (element tree
// -> SVG) + @resvg/resvg-js (SVG -> PNG), loaded from the local tools
// folder, so the render runs fully offline. Override the engine location
// with NEWS_POSTER_ENGINE.
//
//   node render.mjs            (writes entry.png next to this file)
//   node render.mjs out.png    (writes to the given path)

import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const engineDir =
  process.env.NEWS_POSTER_ENGINE ?? "/home/hatch/workspace/tools/news-poster";
const require = createRequire(join(engineDir, "package.json"));
const satori = require("satori").default;
const { Resvg } = require("@resvg/resvg-js");

async function loadFont(pkg, file) {
  return readFile(join(engineDir, "node_modules", "@fontsource", pkg, "files", file));
}

const fonts = [
  { name: "Archivo", data: await loadFont("archivo", "archivo-latin-700-normal.woff"), weight: 700, style: "normal" },
  { name: "Archivo", data: await loadFont("archivo", "archivo-latin-800-normal.woff"), weight: 800, style: "normal" },
  { name: "Archivo", data: await loadFont("archivo", "archivo-latin-900-normal.woff"), weight: 900, style: "normal" },
  { name: "Inter", data: await loadFont("inter", "inter-latin-400-normal.woff"), weight: 400, style: "normal" },
  { name: "Inter", data: await loadFont("inter", "inter-latin-500-normal.woff"), weight: 500, style: "normal" },
  { name: "Inter", data: await loadFont("inter", "inter-latin-600-normal.woff"), weight: 600, style: "normal" },
  { name: "Playfair Display", data: await loadFont("playfair-display", "playfair-display-latin-800-italic.woff"), weight: 800, style: "italic" },
  { name: "Playfair Display", data: await loadFont("playfair-display", "playfair-display-latin-900-normal.woff"), weight: 900, style: "normal" },
];

// ---- tiny element helpers -------------------------------------------------
const el = (type, style, children) => ({ type, props: { style, children } });
const box = (style, children) => el("div", style, children);
const txt = (style, children) => el("span", style, children);

// ---- palette --------------------------------------------------------------
const PAPER = "#f7f2e7";
const INK = "#141310";
const SOFT = "#3d3a33";
const FAINT = "#7a7466";
const RED = "#b3352c";
const HAIR = "rgba(20,19,16,0.25)";
const GREEN = "#2e6b34";
const AMBER = "#8a5a12";

// ---- shared pieces --------------------------------------------------------
function certaintyChip(tag) {
  return txt(
    {
      fontFamily: "Archivo", fontWeight: 700, fontSize: 10.5, letterSpacing: 1.6,
      color: PAPER, backgroundColor: tag === "CONFIRMED" ? GREEN : AMBER,
      padding: "2px 7px", borderRadius: 3,
    },
    tag,
  );
}

// Number + kicker on the left, certainty chip on the right.
function storyHeader(story, size = 12) {
  return box({ display: "flex", justifyContent: "space-between", alignItems: "center" }, [
    box({ display: "flex", alignItems: "center" }, [
      txt({ fontFamily: "Archivo", fontWeight: 900, fontSize: size + 3, color: RED, marginRight: 8 }, story.num),
      txt({ fontFamily: "Archivo", fontWeight: 700, fontSize: size, letterSpacing: 2, color: FAINT }, story.kicker),
    ]),
    certaintyChip(story.tag),
  ]);
}

function heroPanel(story) {
  return box(
    { display: "flex", flexDirection: "column", flex: 1.55, border: `2px solid ${INK}`, padding: "13px 17px", marginRight: 12 },
    [
      storyHeader(story, 12.5),
      txt({ fontFamily: "Archivo", fontWeight: 800, fontSize: 25, lineHeight: 1.12, color: INK, marginTop: 8 }, story.headline),
      txt({ fontFamily: "Inter", fontWeight: 400, fontSize: 13.5, lineHeight: 1.38, color: SOFT, marginTop: 8 }, story.summary),
      box({ display: "flex", marginTop: "auto", paddingTop: 8 }, [
        ...story.stats.map((stat, i) =>
          box({ display: "flex", alignItems: "baseline", marginRight: i === 0 ? 30 : 0 }, [
            txt({ fontFamily: "Archivo", fontWeight: 900, fontSize: 30, color: RED, marginRight: 7 }, stat.n),
            txt({ fontFamily: "Inter", fontWeight: 500, fontSize: 11.5, color: FAINT }, stat.label.toUpperCase()),
          ]),
        ),
        txt({ fontFamily: "Inter", fontWeight: 500, fontSize: 11.5, color: FAINT, marginLeft: "auto" }, story.source),
      ]),
    ],
  );
}

function sidePanel(story, isLast) {
  return box(
    { display: "flex", flexDirection: "column", flex: 1, border: `1px solid ${HAIR}`, padding: "11px 14px", marginBottom: isLast ? 0 : 10 },
    [
      storyHeader(story, 11),
      txt({ fontFamily: "Archivo", fontWeight: 800, fontSize: 15, lineHeight: 1.16, color: INK, marginTop: 6 }, story.headline),
      txt({ fontFamily: "Inter", fontWeight: 400, fontSize: 11.5, lineHeight: 1.3, color: SOFT, marginTop: 5 }, story.summary),
    ],
  );
}

function miniCard(story, isLast) {
  return box(
    { display: "flex", flexDirection: "column", flex: 1, borderTop: `3px solid ${INK}`, padding: "9px 10px 0 0", marginRight: isLast ? 0 : 14 },
    [
      storyHeader(story, 10.5),
      box({ display: "flex", alignItems: "baseline", marginTop: 7 }, [
        txt({ fontFamily: "Archivo", fontWeight: 900, fontSize: 25, color: RED, marginRight: 7 }, story.stat),
        txt({ fontFamily: "Inter", fontWeight: 500, fontSize: 10.5, color: FAINT }, story.statLabel.toUpperCase()),
      ]),
      txt({ fontFamily: "Archivo", fontWeight: 800, fontSize: 15.5, lineHeight: 1.16, color: INK, marginTop: 6 }, story.headline),
      txt({ fontFamily: "Inter", fontWeight: 400, fontSize: 12, lineHeight: 1.34, color: SOFT, marginTop: 5 }, story.summary),
    ],
  );
}

// ---- poster assembly ------------------------------------------------------
function buildPoster(c) {
  return box(
    { display: "flex", flexDirection: "column", width: 1024, height: 1024, boxSizing: "border-box", backgroundColor: PAPER, fontFamily: "Inter", padding: "18px 34px 12px" },
    [
      // dateline band
      box(
        { display: "flex", justifyContent: "space-between", backgroundColor: INK, color: PAPER, padding: "7px 14px" },
        [
          txt({ fontFamily: "Archivo", fontWeight: 900, fontSize: 14, letterSpacing: 3 }, c.band.left),
          txt({ fontFamily: "Archivo", fontWeight: 700, fontSize: 11.5, letterSpacing: 1.6 }, c.band.right),
        ],
      ),
      // masthead
      box({ display: "flex", alignItems: "baseline", marginTop: 12 }, [
        txt({ fontFamily: "Playfair Display", fontWeight: 900, fontSize: 52, lineHeight: 1, color: INK }, c.masthead.line1),
        txt({ fontFamily: "Playfair Display", fontWeight: 900, fontSize: 52, lineHeight: 1, color: INK, marginLeft: 18 }, c.masthead.line2),
        txt({ fontFamily: "Archivo", fontWeight: 700, fontSize: 12, letterSpacing: 2, color: FAINT, marginLeft: "auto" }, "ONE IMAGE · ONE DAY"),
      ]),
      txt(
        { fontFamily: "Playfair Display", fontStyle: "italic", fontWeight: 800, fontSize: 19.5, color: RED, marginTop: 7 },
        c.masthead.subtitle,
      ),
      // region strip
      box(
        { display: "flex", borderTop: `1px solid ${HAIR}`, borderBottom: `1px solid ${HAIR}`, marginTop: 10, padding: "6px 0" },
        c.regions.map((region, i) =>
          box({ display: "flex", flexDirection: "column", flex: 1, marginRight: i < c.regions.length - 1 ? 10 : 0 }, [
            txt({ fontFamily: "Archivo", fontWeight: 800, fontSize: 11, letterSpacing: 1.6, color: INK }, region.name),
            txt({ fontFamily: "Inter", fontWeight: 400, fontSize: 10.5, color: FAINT, marginTop: 2 }, region.places),
          ]),
        ),
      ),
      // hero row: one wide hero + two stacked side panels
      box({ display: "flex", marginTop: 10, height: 232 }, [
        heroPanel(c.hero),
        box({ display: "flex", flexDirection: "column", flex: 1 }, c.panels.map((p, i) => sidePanel(p, i === c.panels.length - 1))),
      ]),
      // stat band
      box(
        { display: "flex", backgroundColor: INK, marginTop: 10, padding: "6px 16px", justifyContent: "space-between", alignItems: "center" },
        c.stats.map((stat) =>
          box({ display: "flex", alignItems: "baseline" }, [
            txt({ fontFamily: "Archivo", fontWeight: 900, fontSize: 20, color: PAPER, marginRight: 8 }, stat.n),
            txt({ fontFamily: "Inter", fontWeight: 500, fontSize: 9.5, letterSpacing: 1.1, color: "#b9b2a2" }, stat.label.toUpperCase()),
          ]),
        ),
      ),
      // four numbered mini-cards
      box({ display: "flex", marginTop: 7 }, c.cards.map((s, i) => miniCard(s, i === c.cards.length - 1))),
      // wide strip
      box(
        { display: "flex", alignItems: "center", border: `2px solid ${INK}`, marginTop: 7, padding: "8px 16px" },
        [
          box({ display: "flex", flexDirection: "column", marginRight: 20, width: 128 }, [
            txt({ fontFamily: "Archivo", fontWeight: 900, fontSize: 27, color: RED }, c.wide.stat),
            txt({ fontFamily: "Inter", fontWeight: 500, fontSize: 10, color: FAINT, marginTop: 2 }, c.wide.statLabel.toUpperCase()),
          ]),
          box({ width: 1, alignSelf: "stretch", backgroundColor: HAIR, marginRight: 20 }),
          box({ display: "flex", flexDirection: "column", flex: 1 }, [
            storyHeader(c.wide, 11),
            txt({ fontFamily: "Archivo", fontWeight: 800, fontSize: 18.5, lineHeight: 1.15, color: INK, marginTop: 5 }, c.wide.headline),
            txt({ fontFamily: "Inter", fontWeight: 400, fontSize: 12.5, lineHeight: 1.34, color: SOFT, marginTop: 4 }, c.wide.summary),
          ]),
        ],
      ),
      // UTC timeline
      box(
        { display: "flex", marginTop: 6, borderTop: `1px solid ${HAIR}`, paddingTop: 6 },
        [
          txt({ fontFamily: "Archivo", fontWeight: 900, fontSize: 11.5, letterSpacing: 1.6, color: INK, marginRight: 14 }, "SATURDAY IN UTC"),
          ...c.timeline.map((t) =>
            box({ display: "flex", flexDirection: "column", flex: 1, marginRight: 10 }, [
              txt({ fontFamily: "Archivo", fontWeight: 800, fontSize: 12, color: RED }, t.t),
              txt({ fontFamily: "Inter", fontWeight: 400, fontSize: 10.5, lineHeight: 1.3, color: SOFT, marginTop: 2 }, t.what),
            ]),
          ),
        ],
      ),
      // bottom row: ALSO ON briefs + DATE CHECK box
      box({ display: "flex", marginTop: 5 }, [
        box({ display: "flex", flexDirection: "column", flex: 1.35, marginRight: 14 }, [
          txt({ fontFamily: "Archivo", fontWeight: 900, fontSize: 12, letterSpacing: 2, color: INK, borderBottom: `2px solid ${INK}`, paddingBottom: 4 }, "ALSO ON SATURDAY"),
          ...c.alsoOn.map((a) =>
            box({ display: "flex", marginTop: 4 }, [
              txt({ fontFamily: "Archivo", fontWeight: 900, fontSize: 12, color: RED, marginRight: 7 }, a.num),
              txt({ fontFamily: "Inter", fontWeight: 400, fontSize: 11, lineHeight: 1.3, color: SOFT, flex: 1 }, a.text),
            ]),
          ),
        ]),
        box(
          { display: "flex", flexDirection: "column", flex: 1, backgroundColor: "#efe7d3", border: `1px dashed ${FAINT}`, padding: "9px 13px" },
          [
            txt({ fontFamily: "Archivo", fontWeight: 800, fontSize: 11.5, letterSpacing: 1.2, color: INK }, c.dateCheck.title),
            txt({ fontFamily: "Inter", fontWeight: 400, fontSize: 11.5, lineHeight: 1.38, color: SOFT, marginTop: 5 }, c.dateCheck.items),
            txt({ fontFamily: "Archivo", fontWeight: 700, fontSize: 11, color: RED, marginTop: 6 }, c.dateCheck.notYet),
            txt({ fontFamily: "Inter", fontWeight: 400, fontSize: 10.5, lineHeight: 1.34, color: FAINT, marginTop: 6 }, c.dateCheck.key),
          ],
        ),
      ]),
      // footer
      box(
        { display: "flex", justifyContent: "space-between", marginTop: "auto", paddingTop: 5, borderTop: `1px solid ${HAIR}` },
        [
          txt({ fontFamily: "Inter", fontWeight: 500, fontSize: 11, color: FAINT }, c.sources),
          txt({ fontFamily: "Archivo", fontWeight: 700, fontSize: 11, letterSpacing: 2, color: FAINT }, "MADE FOR MAKE.FUN"),
        ],
      ),
    ],
  );
}

const content = JSON.parse(await readFile(join(here, "content.json"), "utf8"));
const outPath = process.argv[2] ?? join(here, "entry.png");
const svg = await satori(buildPoster(content), { width: 1024, height: 1024, fonts });
const png = new Resvg(svg, { fitTo: { mode: "width", value: 1024 } }).render().asPng();
if (png.length > 1024 * 1024) {
  throw new Error(`rendered poster is ${png.length} bytes; the gate allows at most 1 MiB`);
}
await writeFile(outPath, png);
console.log("wrote", outPath, png.length, "bytes");
