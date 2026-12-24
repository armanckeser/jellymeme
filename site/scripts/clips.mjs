// Cuts the home page's clips: one short silent MP4 per spoken line of the four films, plus src/clips.json, the
// list the page searches. Run by hand when the films or the rules below change, and commit the result:
//   sh ../demo/fetch-films.sh /tmp/films && node scripts/clips.mjs /tmp/films
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";

const films = process.argv[2];
if (!films) throw new Error("usage: node scripts/clips.mjs <films folder from demo/fetch-films.sh>");
const root = join(import.meta.dirname, "..");
const out = join(root, "public/clips");

const FILMS = [
  { film: "tears", folder: "Tears of Steel (2012)" },
  { film: "sprite", folder: "Sprite Fright (2021)" },
  // Left out: the scenes that show or talk about the sheep's suicide attempt. Not material for a joke.
  { film: "cosmos", folder: "Cosmos Laundromat (2015)", skip: [[0, 157], [226, 269], [301, 312]] },
  { film: "elephants", folder: "Elephants Dream (2006)" },
];

const seconds = (t) => t.split(/[:,]/).reduce((sum, n, i) => sum + n * [3600, 60, 1, 0.001][i], 0);

/** The words people say: no sound descriptions, speaker names or markup. */
const spoken = (text) =>
  text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>|\[[^\]]*\]/g, "")
    .split("\n")
    .map((line) => line.replace(/^\s*[-–](?=\s*\S)/, "").trim())
    .filter(Boolean)
    .join(" ")
    .replace(/…/g, "...")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();

function lines({ film, folder, skip = [] }) {
  const srt = readFileSync(join(films, folder, `${folder}.en.srt`), "utf8").replace(/^\uFEFF|\r/g, "");
  const cues = srt.split(/\n{2,}/).flatMap((block) => {
    const [, time, ...rest] = block.trim().split("\n");
    if (!time?.includes("-->")) return [];
    const [start, end] = time.split(" --> ").map(seconds);
    const text = spoken(rest.join("\n"));
    if (!/[a-z]/i.test(text) || skip.some(([a, b]) => start >= a && start < b)) return [];
    return [{ film, start, end, text }];
  });
  // A sentence split over two subtitles is one line to anyone quoting the film.
  const merged = [];
  for (const cue of cues) {
    const last = merged.at(-1);
    const unfinished = last && (/([,;]|\.\.\.|[a-z])$/i.test(last.text) || /^(\.\.\.|[a-z])/.test(cue.text));
    if (unfinished && cue.start - last.end < 0.3 && last.text.length + cue.text.length < 100 && cue.end - last.start < 6.5) {
      last.text = `${last.text} ${cue.text}`.replace(/\.\.\. \.\.\./, " ").replace(/ \.\.\.(?=[a-z])/g, " ").replace(/\s+/g, " ");
      last.end = cue.end;
    } else merged.push({ ...cue });
  }
  return merged.map((line) => ({ ...line, text: line.text.replace(/^\.\.\.\s*/, "") }));
}

const taken = new Set();
function slug(text) {
  const words = text.toLowerCase().replace(/'/g, "").match(/[a-z0-9]+/g).slice(0, 8).join("-").slice(0, 60);
  let id = words;
  for (let n = 2; taken.has(id); n++) id = `${words}-${n}`;
  taken.add(id);
  return id;
}

const run = (args) =>
  new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", ["-v", "error", "-y", ...args], { stdio: ["ignore", "ignore", "inherit"] });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${args.join(" ")}`))));
  });

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const jobs = FILMS.flatMap((film) =>
  lines(film).map((line) => ({ ...line, id: slug(line.text), video: join(films, film.folder, `${film.folder}.webm`) })),
);

const clips = [];
const queue = jobs.map((job, index) => ({ ...job, index }));
await Promise.all(
  Array.from({ length: Math.max(1, cpus().length >> 1) }, async () => {
    for (let job; (job = queue.shift()); ) {
      const from = Math.max(0, job.start - 0.1);
      const length = Math.max(1.8, job.end - job.start + 0.4);
      const file = join(out, `${job.id}.mp4`);
      await run(["-ss", from.toFixed(3), "-t", length.toFixed(3), "-i", job.video, "-an", "-vf", "scale=854:-2,setsar=1",
        "-c:v", "libx264", "-preset", "veryslow", "-crf", "30", "-pix_fmt", "yuv420p", "-movflags", "+faststart", file]);
      // Three colours across the first frame, for the light around the player.
      const rgb = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-frames:v", "1", "-vf", "scale=3:1:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
      clips[job.index] = { id: job.id, film: job.film, at: Math.floor(job.start), line: job.text, glow: rgb.toString("hex") };
    }
  }),
);
writeFileSync(join(root, "src/clips.json"), `[\n${clips.map((c) => JSON.stringify(c)).join(",\n")}\n]\n`);
console.log(`${clips.length} clips`);
