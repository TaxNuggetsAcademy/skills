// Turns Kokoro's per-sentence audio and word timestamps into the player timeline, and mixes the voice with a ducked,
// self-synthesised lofi bed. Usage: node build.mjs <storyboard.json> <build dir>
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [storyboardPath, buildDir] = process.argv.slice(2);
const storyboard = JSON.parse(readFileSync(storyboardPath, "utf8"));
const kokoro = JSON.parse(readFileSync(join(buildDir, "audio/kokoro-sentences.json"), "utf8"));
const { leadIn = 0.5, sentenceGap = 0.08, sceneGap = 0.5, tail = 2.6 } = storyboard.timing ?? {};
const normalise = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
const phrases = Object.entries(storyboard.pronunciations ?? {})
  .map(([written, spoken]) => ({ writtenWords: written.split(/\s+/).map(normalise), letters: normalise(spoken) }))
  .sort((first, second) => second.writtenWords.length - first.writtenWords.length);

/** Times each written word from Kokoro's tokens; a respelled phrase shares its span across its words by length. */
function alignWords(sentence, tokens, start) {
  const words = sentence.text.split(/\s+/);
  const timedWords = [];
  let tokenIndex = 0;
  for (let index = 0; index < words.length; ) {
    const phrase = phrases.find(({ writtenWords }) =>
      writtenWords.every((word, offset) => normalise(words[index + offset] ?? "") === word),
    );
    const unitWords = words.slice(index, index + (phrase?.writtenWords.length ?? 1));
    const letters = phrase?.letters ?? normalise(words[index]);
    const first = tokens[tokenIndex];
    let joined = "";
    while (joined.length < letters.length && tokenIndex < tokens.length) joined += normalise(tokens[tokenIndex++].text);
    if (joined !== letters) {
      throw new Error(
        `"${sentence.id}": expected "${letters}", Kokoro said "${joined}". Spell numbers out or add a pronunciation.`,
      );
    }
    const span = tokens[tokenIndex - 1].end - first.start;
    const totalLetters = unitWords.reduce((sum, word) => sum + normalise(word).length, 0);
    let cursor = start + first.start;
    for (const word of unitWords) {
      const length = (span * normalise(word).length) / totalLetters;
      timedWords.push({ word, start: +cursor.toFixed(3), end: +(cursor + length).toFixed(3) });
      cursor += length;
    }
    index += unitWords.length;
  }
  if (tokenIndex < tokens.length) throw new Error(`"${sentence.id}": Kokoro said extra words after "${words.at(-1)}".`);
  return timedWords;
}

let cursor = leadIn;
const sentences = storyboard.sentences.map((sentence, index) => {
  if (index > 0) cursor += storyboard.sentences[index - 1].scene === sentence.scene ? sentenceGap : sceneGap;
  const spoken = kokoro.sentences[index];
  if (spoken?.id !== sentence.id) throw new Error(`Audio is stale for sentence "${sentence.id}"; rerun tts.py.`);
  const tokens = spoken.tokens.filter((token) => normalise(token.text));
  const duration = Math.min(spoken.duration, tokens.at(-1).end + 0.3);
  const timed = { ...sentence, start: +cursor.toFixed(3), duration, words: alignWords(sentence, tokens, cursor) };
  cursor += duration;
  return timed;
});
const totalDuration = +(cursor + tail).toFixed(3);
const timeline = JSON.stringify({ ...storyboard, totalDuration, sentences });
writeFileSync(join(buildDir, "timeline.json"), timeline);
writeFileSync(join(buildDir, "timeline.js"), `window.STORYBOARD = ${timeline};\n`);

const ffmpeg = (...args) => execFileSync("ffmpeg", ["-y", "-v", "error", ...args.flat(2)], { stdio: "inherit" });
const audioFile = (index) => join(buildDir, `audio/s${String(index).padStart(2, "0")}.wav`);
const delays = sentences.map(
  (sentence, index) => `[${index}]aresample=48000,adelay=${Math.round(sentence.start * 1000)}:all=1[v${index}]`,
);
const voiceMix = `${sentences.map((_, index) => `[v${index}]`).join("")}amix=inputs=${sentences.length}:normalize=0,apad,atrim=0:${totalDuration},loudnorm=I=-16:TP=-1.5:LRA=11[voice]`;
ffmpeg(
  sentences.map((_, index) => ["-i", audioFile(index)]),
  "-filter_complex",
  `${delays.join(";")};${voiceMix}`,
  "-map",
  "[voice]",
  "-ac",
  "2",
  "-ar",
  "48000",
  join(buildDir, "voice.wav"),
);

execFileSync(
  process.env.VENV_PYTHON,
  ["-I", join(import.meta.dirname, "music.py"), String(totalDuration), join(buildDir, "music-raw.wav")],
  { stdio: "inherit" },
);
const mixGraph = [
  // The bed sits at -26 LUFS and ducks about 3 dB under speech, so the voice stays clearly on top.
  `[1]loudnorm=I=-26:TP=-8,aresample=48000,afade=t=in:d=2.5,afade=t=out:st=${Math.max(0, totalDuration - 3.5)}:d=3.5[bed]`,
  "[0]asplit=2[vo][key]",
  "[bed][key]sidechaincompress=threshold=0.05:ratio=2:attack=80:release=600,asplit=2[duckedmix][duckedout]",
  "[vo][duckedmix]amix=inputs=2:normalize=0,alimiter=limit=0.82:level=disabled[mix]",
].join(";");
ffmpeg(
  "-i",
  join(buildDir, "voice.wav"),
  "-i",
  join(buildDir, "music-raw.wav"),
  "-filter_complex",
  mixGraph,
  "-map",
  "[mix]",
  "-ac",
  "2",
  join(buildDir, "mix.wav"),
  "-map",
  "[duckedout]",
  join(buildDir, "music-ducked.wav"),
);
console.log(`Timeline ${totalDuration.toFixed(1)}s, ${sentences.length} sentences`);
