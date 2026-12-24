// Makes the GIF behind every clip on the home page: public/gif/<id>.gif, with the line and the film's credit
// burned in. The GIFs are 200 MB together, so they are built on deploy (the Pages workflow) and never committed.
// Needs ffmpeg, gifsicle and the Liberation Sans font. An optional argument limits the run to ids containing it.
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const read = (file) => JSON.parse(readFileSync(join(root, "src", file), "utf8"));
const films = read("films.json");
const clips = read("clips.json").filter((clip) => clip.id.includes(process.argv[2] ?? ""));
const out = join(root, "public/gif");
const work = mkdtempSync(join(tmpdir(), "gifs-"));
mkdirSync(out, { recursive: true });

const run = (command, args) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "ignore", "inherit"], cwd: work });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${command} ${args.join(" ")}`))));
  });

const captions = (line, film) => `[Script Info]
ScriptType: v4.00+
PlayResX: 480
PlayResY: ${film.height}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Line,Liberation Sans,31,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,2.4,0,2,18,18,12,1
Style: Credit,Liberation Sans,12,&H30FFFFFF,&H30FFFFFF,&H60000000,&H00000000,0,0,0,0,100,100,0,0,1,1,0,7,7,7,5,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.00,0:01:00.00,Line,,0,0,0,,${line}
Dialogue: 0,0:00:00.00,0:01:00.00,Credit,,0,0,0,,${film.title} © ${film.by}, ${film.license}
`;

const queue = clips.filter((clip) => !existsSync(join(out, `${clip.id}.gif`)));
console.log(`${queue.length} GIFs to make`);
await Promise.all(
  cpus().map(async (_, worker) => {
    for (let clip; (clip = queue.shift()); ) {
      const film = films[clip.film];
      writeFileSync(join(work, `${worker}.ass`), captions(clip.line, film));
      await run("ffmpeg", ["-v", "error", "-y", "-i", join(root, "public/clips", `${clip.id}.mp4`), "-filter_complex",
        `fps=12,scale=480:${film.height}:flags=lanczos,subtitles=${worker}.ass,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`,
        "-loop", "0", `${worker}.gif`]);
      const credit = `${film.title} (c) ${film.by}, ${film.license} (${film.licenseUrl}), ${film.source}. Trimmed and captioned. This GIF has the same license.`;
      await run("gifsicle", ["-O3", "--lossy=60", "--no-warnings", "--comment", credit, `${worker}.gif`, "-o", `${worker}.done.gif`]);
      copyFileSync(join(work, `${worker}.done.gif`), join(out, `${clip.id}.gif`));
    }
  }),
);
