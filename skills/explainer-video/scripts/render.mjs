// Renders a built explainer in the installed Google Chrome, encodes it with the mixed audio, then checks it:
// the 120 s hard limit, loudness, caption sync against the voice, and a frame contact sheet to inspect.
// Usage: node render.mjs <build dir> <output.mp4>
//        node render.mjs <build dir> <stills dir> --stills 3,12.5,40
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [buildDir, output, stillsFlag, stillsList] = process.argv.slice(2);
const MAX_SECONDS = 120;
const FPS = 30;
const { totalDuration, sentences } = JSON.parse(readFileSync(join(buildDir, "timeline.json"), "utf8"));
const failures = [];

function checkLength(seconds, subject) {
  if (seconds <= MAX_SECONDS) return;
  console.error(
    `${subject} is ${seconds.toFixed(1)}s, over the ${MAX_SECONDS}s hard limit. Cut the script toward 60s.`,
  );
  process.exit(1);
}
const ffmpeg = (...args) => execFileSync("ffmpeg", ["-y", "-v", "error", ...args]);
const ffmpegLog = (...args) =>
  spawnSync("ffmpeg", ["-hide_banner", "-nostats", ...args, "-f", "null", "-"], { encoding: "utf8" }).stderr;
function loudness(path) {
  const summary = ffmpegLog("-i", path, "-af", "ebur128=peak=true").split("Summary:").at(-1);
  const read = (label) => Number(summary.match(new RegExp(`${label}:\\s+(-?[\\d.]+)`))?.[1]);
  return { integrated: read("I"), truePeak: read("Peak") };
}

checkLength(totalDuration, "Timeline");
const { chromium } = createRequire(join(process.env.EXPLAINER_ROOT, "node/"))("playwright-core");
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on("pageerror", (error) => failures.push(`page error: ${error.message}`));
await page.goto(pathToFileURL(join(buildDir, "player.html")).href);
await page.evaluate(() => window.playerReady);
if (failures.length) throw new Error(failures.join("\n"));
const stage = await page.$("#stage");
const frameAt = async (time, options) => {
  await page.evaluate((at) => window.renderAt(at), time);
  return stage.screenshot(options);
};

if (stillsFlag === "--stills") {
  for (const time of stillsList.split(",").map(Number)) {
    await frameAt(time, { path: join(output, `still-${time.toFixed(1).padStart(5, "0")}.png`) });
  }
} else {
  const encoder = spawn(
    "ffmpeg",
    [
      ..."-y -v error -f image2pipe -framerate".split(" "),
      String(FPS),
      ..."-i - -i".split(" "),
      join(buildDir, "mix.wav"),
      ..."-c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -c:a aac -b:a 160k -shortest -movflags +faststart".split(" "),
      output,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  for (let frame = 0; frame < Math.ceil(totalDuration * FPS); frame += 1) {
    const image = await frameAt(frame / FPS, { type: "jpeg", quality: 92 });
    if (!encoder.stdin.write(image)) await new Promise((resolve) => encoder.stdin.once("drain", resolve));
  }
  encoder.stdin.end();
  if ((await new Promise((resolve) => encoder.on("close", resolve))) !== 0) throw new Error("ffmpeg failed to encode");
}
await browser.close();

if (stillsFlag !== "--stills") {
  const duration = Number(
    execFileSync("ffprobe", [..."-v error -show_entries format=duration -of csv=p=0".split(" "), output]),
  );
  checkLength(duration, "Rendered video");
  const mix = loudness(output);
  const voice = loudness(join(buildDir, "voice.wav"));
  const music = loudness(join(buildDir, "music-ducked.wav"));
  console.log(`${output}: ${duration.toFixed(1)}s, ${mix.integrated} LUFS, true peak ${mix.truePeak} dBFS`);
  console.log(`Voice ${voice.integrated} LUFS, ducked music ${music.integrated} LUFS`);
  if (Math.abs(mix.integrated + 16) > 1.5) failures.push("loudness is not within 1.5 LU of -16 LUFS");
  if (mix.truePeak > -1) failures.push("true peak is above -1 dBFS");

  // Each sentence's first caption must start within 0.15 s of the voice starting after a pause.
  const silenceLog = ffmpegLog("-i", join(buildDir, "voice.wav"), "-af", "silencedetect=n=-40dB:d=0.25");
  const onsets = [0, ...[...silenceLog.matchAll(/silence_end: ([\d.]+)/g)].map((match) => Number(match[1]))];
  for (const sentence of sentences) {
    const offBy = Math.min(...onsets.map((onset) => Math.abs(onset - sentence.words[0].start)));
    if (offBy > 0.15) failures.push(`caption for "${sentence.id}" starts ${offBy.toFixed(2)}s off the voice`);
  }

  const framesDir = join(buildDir, "check-frames");
  rmSync(framesDir, { recursive: true, force: true });
  mkdirSync(framesDir);
  sentences.forEach((sentence, index) => {
    const time = sentence.start + sentence.duration / 2;
    const frame = join(framesDir, `frame-${String(index).padStart(2, "0")}.png`);
    ffmpeg("-ss", String(time), "-i", output, "-frames:v", "1", "-vf", "scale=300:-1", frame);
    const word = sentence.words.filter((entry) => entry.start <= time).at(-1).word;
    console.log(`frame ${index} at ${time.toFixed(1)}s should caption "${word}"`);
  });
  const sheet = join(buildDir, "check-sheet.png");
  ffmpeg(
    "-pattern_type",
    "glob",
    "-i",
    join(framesDir, "frame-*.png"),
    "-vf",
    `tile=7x${Math.ceil(sentences.length / 7)}`,
    sheet,
  );
  console.log(`Look at ${sheet}: each frame shows its caption, scenes are drawn, nothing overlaps.`);
}
if (failures.length) {
  console.error(`Check failed: ${failures.join("; ")}`);
  process.exit(1);
}
