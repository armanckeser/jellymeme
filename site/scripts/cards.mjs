// Draws the pictures people see when a link to Jellymeme is shared: one per page, plus GitHub's
// (img/share-card.png, uploaded by hand under the repository's Settings, Social preview).
// Run after changing a line or a title: node scripts/cards.mjs   (needs Chrome; CHROME overrides the path)
// Every card is the product in one look: the line somebody types, and the frame Jellymeme finds.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const site = fileURLToPath(new URL("..", import.meta.url));
const chrome = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const steel = "Tears of Steel © Blender Foundation, CC BY 3.0";
const sprite = "Sprite Fright © Blender Studio, CC BY 4.0";
const cosmos = "Cosmos Laundromat © Blender Foundation, CC BY-SA 3.0";

const cards = [
  { out: "../img/share-card.png", h: 640, frame: "broke", y: "100%", typed: "you broke my heart", line: "You broke my heart.", label: "Giphy for your Jellyfin library", credit: steel },
  { out: "public/link-preview.jpg", h: 630, frame: "broke", y: "100%", typed: "you broke my heart", line: "You broke my heart.", label: "Giphy for your Jellyfin library", credit: steel },
  { out: "public/guides/find-movie-by-quote.jpg", h: 630, frame: "brain", typed: "this is pretty freaky", line: "This is pretty freaky.", label: "Find a movie by a quote", credit: steel },
  { out: "public/guides/frinkiac-for-any-show.jpg", h: 630, frame: "wolf", typed: "does anyone choose to be a wolf", line: "One doesn't even choose to be a wolf.", label: "Frinkiac for any show you own", credit: cosmos },
  { out: "public/guides/movie-gif-maker.jpg", h: 630, frame: "freaked", typed: "freaked out, having nightmares", line: "I'm freaked out! I have nightmares…", label: "Make a GIF from a movie you own", credit: steel },
  { out: "public/guides/jellyfin-plugins.jpg", h: 630, frame: "mushrooms", typed: "it's a new species", line: "It's incredible. It's a new species.", label: "The best Jellyfin plugins", credit: sprite },
  { out: "public/guides/jellyfin-apps.jpg", h: 630, frame: "gang", typed: "", line: "", label: "Apps to run beside Jellyfin", credit: sprite },
];

const logo = readFileSync(join(site, "public/favicon.svg"), "utf8");
const glass = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/></svg>';
const dir = mkdtempSync(join(tmpdir(), "cards-"));

for (const { out, h, frame, y = "50%", typed, line, label, credit } of cards) {
  const w = h * 2 === 1280 ? 1280 : 1200;
  const page = join(dir, "card.html"), shot = join(dir, "card.png"), target = join(site, out);
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource-variable/inter@5/index.css"><style>
  * { box-sizing: border-box; margin: 0; }
  body { width: ${w}px; height: ${h}px; overflow: hidden; background: #0f0c0a; color: #f7f3ee; font-family: "Inter Variable", sans-serif; }
  .film { position: relative; height: ${h - 118}px; background: url("${pathToFileURL(join(site, "cards", frame + ".jpg"))}") 50% ${y} / cover; }
  .film::after { content: ""; position: absolute; inset: 55% 0 0; background: linear-gradient(#0000, #0009); }
  .credit { position: absolute; z-index: 1; top: 14px; right: 18px; font-size: 16px; text-shadow: 0 0 4px #000, 0 1px 2px #000; }
  .line { position: absolute; z-index: 1; inset: auto 60px ${typed ? 50 : 40}px; text-align: center; font: 700 ${line.length > 24 ? 60 : 84}px/1.08 Arial; -webkit-text-stroke: 0.16em #000; paint-order: stroke fill; letter-spacing: -0.01em; text-wrap: balance; }
  .typed { position: absolute; z-index: 1; left: 50%; bottom: -36px; translate: -50% 0; min-width: 600px; height: 76px; padding: 0 30px 0 24px; display: flex; align-items: center; gap: 16px; border-radius: 20px; background: #0f0c0a; border: 2px solid #f08a3c; font-size: 34px; font-weight: 500; white-space: nowrap; }
  .typed svg { width: 34px; color: #f08a3c; flex: none; }
  .typed i { width: 3px; height: 38px; margin-left: -12px; background: #f08a3c; }
  .bar { position: absolute; inset: auto 40px 0; height: ${typed ? 82 : 118}px; padding-bottom: ${typed ? 12 : 0}px; display: flex; align-items: center; justify-content: space-between; font-size: 30px; }
  .brand { display: flex; align-items: center; gap: 14px; font-weight: 700; } .brand svg { width: 44px; }
  .label { color: #d9d0c7; font-weight: 500; }
  </style><div class="film"><p class="credit">${credit}</p>${line && `<p class="line">${line}</p>`}${typed && `<div class="typed">${glass}${typed}<i></i></div>`}</div>
  <div class="bar"><span class="brand">${logo}Jellymeme</span><span class="label">${label}</span></div>`);
  execFileSync(chrome, ["--headless=new", "--hide-scrollbars", "--allow-file-access-from-files", "--virtual-time-budget=8000", `--window-size=${w},${h}`, `--user-data-dir=${join(dir, "profile")}`, `--screenshot=${shot}`, pathToFileURL(page).href], { stdio: "ignore" });
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", shot, ...(target.endsWith(".jpg") ? ["-q:v", "3"] : []), target]);
  console.log(out);
}
