import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "_staging");
const base = "/offlineobjects-staging";
const textExt = new Set([".html", ".css", ".js", ".svg", ".webmanifest"]);

const skip = new Set([".git", ".github", "_staging", "scripts", "node_modules", "CNAME"]);

rmSync(out, { recursive: true, force: true });
mkdirSync(out);

for (const entry of readdirSync(root)) {
  if (skip.has(entry)) continue;
  cpSync(path.join(root, entry), path.join(out, entry), { recursive: true });
}

function rewritePaths(text) {
  return text.replace(/(=["']|url\()\/(?!offlineobjects-staging\/)/g, `$1${base}/`);
}

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const file = path.join(dir, name);
    if (statSync(file).isDirectory()) {
      walk(file);
      continue;
    }
    if (!textExt.has(path.extname(file))) continue;
    let text = rewritePaths(readFileSync(file, "utf8"));
    if (path.extname(file) === ".html") text = markStaging(text);
    writeFileSync(file, text);
  }
}

function markStaging(html) {
  const meta = `    <meta name="robots" content="noindex, nofollow" />\n`;
  const banner = `    <div class="staging-banner" role="note">Staging preview. This is not live on offlineobjects.space.</div>\n`;
  const style = `    <style>
      .staging-banner {
        position: sticky;
        top: 0;
        z-index: 70;
        margin: 0;
        padding: 0.55rem 1.25rem;
        background: #1c1a18;
        color: #f4f1ea;
        font-family: Outfit, sans-serif;
        font-size: 0.78rem;
        letter-spacing: 0.04em;
        text-align: center;
      }
    </style>\n`;
  if (!html.includes('name="robots"')) html = html.replace("<head>", `<head>\n${meta}`);
  if (!html.includes("staging-banner")) {
    html = html.replace("</head>", `${style}  </head>`);
    html = html.replace(/<body([^>]*)>/, `<body$1>\n${banner}`);
  }
  return html;
}

walk(out);
writeFileSync(path.join(out, "robots.txt"), "User-agent: *\nDisallow: /\n");
writeFileSync(path.join(out, ".nojekyll"), "");
console.log(`Staging site written to ${out}`);
