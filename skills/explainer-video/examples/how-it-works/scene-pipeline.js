// How-it-works example, scenes 3 and 4: the skill band (voice, sync, render) and the output band (checks, the limit).
// Built after scene-repo.js, so the bands sit behind it.
window.defineScene(
  (() => {
    let parts;

    function buildVoice({ group, text, rect, stroke, pill, COLORS }) {
      const voice = group("voice-card");
      rect(voice, 60, 1270, 960, 440, { radius: 24, line: 6 });
      text(voice, 90, 1335, "scripts/tts.py", { size: 34, cls: "mono" });
      pill(voice, 840, 1295, "KOKORO", { fill: COLORS.primary, color: COLORS.card });
      const wave = group("wave", voice);
      for (let bar = 0; bar < 44; bar += 1) {
        const height = 16 + Math.abs(Math.sin(bar * 1.7) * 46 + Math.sin(bar * 0.45) * 22);
        stroke(wave, `M${110 + bar * 20},${1435 - height / 2} v${height}`, COLORS.primary, 10);
      }
      const words = [
        ["Kokoro", "0.00s", 110],
        ["speaks", "0.41s", 330],
        ["each", "0.78s", 545],
        ["sentence", "0.97s", 720],
      ].map(([word, stamp, x], index) => {
        const label = group(`voice-word-${index}`, voice);
        stroke(label, `M${x + 4},1500 v30`, COLORS.ink, 5);
        text(label, x, 1580, word, { size: 32, cls: "mono" });
        const time = group(`voice-stamp-${index}`, voice);
        rect(time, x - 4, 1608, 130, 52, { fill: COLORS.highlightSoft, stroke: COLORS.ink, radius: 26, line: 3 });
        text(time, x + 61, 1644, stamp, { size: 27, anchor: "middle", cls: "mono" });
        return { label, time };
      });
      return { voiceWords: words };
    }

    function buildSync({ group, text, rect, circle, stroke, drawn, el, camera, COLORS }) {
      const sync = group("sync-card");
      rect(sync, 60, 1810, 960, 520, { radius: 24, line: 6 });
      text(sync, 90, 1875, "player/player.js", { size: 34, cls: "mono" });
      stroke(sync, "M110,1960 H970", COLORS.rule, 6);
      const wordXs = [130, 300, 560, 760];
      const syncWords = ["animation", "camera", "lands", "word"].map((word, index) => {
        const label = group(`sync-word-${index}`, sync);
        stroke(label, `M${wordXs[index]},1945 v30`, COLORS.ink, 5);
        text(label, wordXs[index] - 10, 2015, word, { size: 28, cls: "mono" });
        return label;
      });
      const box = group("sync-box", sync);
      rect(box, 110, 2130, 170, 120, { fill: COLORS.highlight, radius: 16, line: 5 });
      const frame = group("sync-frame", sync);
      el("rect", { x: 300, y: 2090, width: 300, height: 210, rx: 18, fill: "none", stroke: COLORS.ink, "stroke-width": 5, "stroke-dasharray": "18 12" }, frame);
      text(frame, 450, 2280, "camera", { size: 27, anchor: "middle", cls: "mono" });
      const dot = group("sync-dot", sync);
      circle(dot, 760, 2190, 70, COLORS.success, { line: 5 });
      const links = [
        "M150,2030 C 150,2080 190,2090 195,2120",
        "M330,2030 C 330,2060 380,2070 400,2085",
        "M760,2030 C 760,2070 760,2090 760,2110",
      ].map((d) => drawn(camera, d, { width: 6 }));
      return { syncWords, links };
    }

    function buildRender({ group, text, rect, circle, stroke, pill, drawn, camera, COLORS }) {
      const film = group("film");
      rect(film, 80, 2480, 440, 250, { fill: COLORS.ink, radius: 18, line: 5 });
      for (let hole = 0; hole < 9; hole += 1) {
        rect(film, 100 + hole * 46, 2495, 22, 18, { fill: COLORS.surface, stroke: "none", radius: 4 });
        rect(film, 100 + hole * 46, 2697, 22, 18, { fill: COLORS.surface, stroke: "none", radius: 4 });
      }
      [0, 1, 2].forEach((frame) => {
        const x = 100 + frame * 140;
        rect(film, x, 2530, 120, 150, { fill: COLORS.background, stroke: "none", radius: 8 });
        rect(film, x + 16, 2560 + frame * 18, 88, 40, { fill: COLORS.highlight, radius: 6, line: 3 });
        circle(film, x + 60, 2645, 14, COLORS.primary, { line: 3 });
      });
      text(film, 300, 2790, "Chrome · 30 fps", { size: 32, weight: 700, fill: COLORS.card, anchor: "middle" });

      const music = group("music");
      rect(music, 600, 2480, 400, 250, { radius: 22, line: 6 });
      text(music, 630, 2540, "scripts/music.py", { size: 30, cls: "mono" });
      [0, 1, 2].forEach((note) => {
        const x = 680 + note * 110;
        const y = 2665 - (note % 2) * 40;
        circle(music, x, y, 22, COLORS.ink, { line: 0 });
        stroke(music, `M${x + 20},${y} v-80 l40,14`, COLORS.ink, 7);
      });

      pill(group("voice-pill"), 60, 2945, "VOICE", { fill: COLORS.card, color: COLORS.ink });
      const mixer = group("ffmpeg");
      rect(mixer, 300, 2900, 480, 130, { fill: COLORS.ink, stroke: COLORS.card, radius: 24, line: 6 });
      text(mixer, 540, 2985, "ffmpeg", { size: 60, fill: COLORS.card, anchor: "middle", cls: "mono" });
      const feeds = [
        "M300,2810 C 300,2860 360,2870 380,2890",
        "M800,2740 C 800,2830 720,2860 700,2890",
        "M180,2972 H285",
      ].map((d) => drawn(camera, d));
      const toOutput = drawn(camera, "M540,3040 V3530");
      return { feeds, toOutput };
    }

    function buildOutput({ group, text, rect, circle, stroke, COLORS }) {
      const video = group("mp4-card");
      rect(video, 140, 3560, 800, 560, { radius: 28, line: 6 });
      rect(video, 140, 3560, 800, 90, { fill: COLORS.primary, stroke: "none", radius: 28 });
      rect(video, 140, 3610, 800, 40, { fill: COLORS.primary, stroke: "none", radius: 0 });
      text(video, 180, 3620, "out/how-it-works.mp4", { size: 34, fill: COLORS.card, cls: "mono" });
      const checks = ["≤ 120 s long", "−16 LUFS loud", "captions ±0.15 s"].map((label, index) => {
        const row = group(`check-${index}`, video);
        const y = 3720 + index * 125;
        rect(row, 180, y, 720, 100, { fill: COLORS.pale, stroke: COLORS.rule, radius: 16, line: 3 });
        circle(row, 240, y + 50, 30, COLORS.success, { line: 4 });
        stroke(row, `M225,${y + 50} l11,11 l20,-22`, COLORS.card, 7);
        text(row, 300, y + 62, label, { size: 36, weight: 700, cls: index ? "mono" : "" });
        return row;
      });
      const limit = group("limit-card");
      rect(limit, 140, 4190, 800, 300, { stroke: COLORS.danger, radius: 28, line: 8 });
      const speaker = group("speaker", limit);
      stroke(speaker, "M200,4310 h40 l50,-45 v170 l-50,-45 h-40 z", COLORS.ink, 8);
      const cross = stroke(limit, "M215,4285 L330,4425 M330,4285 L215,4425", COLORS.danger, 14);
      text(limit, 380, 4325, "Pronunciation", { size: 48, cls: "display" });
      text(limit, 380, 4390, "unverified: listen first", { size: 32, weight: 600, fill: COLORS.muted });
      return { checks, cross };
    }

    function render(time, { show, draw, cue }) {
      show("voice-card", time, cue("voice", -0.2), { kind: "rise" });
      parts.voiceWords.forEach(({ label, time: stamp }, index) => {
        show(label, time, cue("voice", 0.25 + index * 0.3));
        show(stamp, time, cue("stamps", index * 0.12));
      });

      show("sync-card", time, cue("sync", -0.2), { kind: "rise" });
      parts.syncWords.forEach((word, index) => show(word, time, cue(["animation", "cameraMove", "lands", "lands"][index], index === 3 ? 0.35 : 0)));
      draw(parts.links[0], time, cue("animation", 0.1), { duration: 0.35 });
      show("sync-box", time, cue("animation", 0.4));
      draw(parts.links[1], time, cue("cameraMove", 0.1), { duration: 0.35 });
      show("sync-frame", time, cue("cameraMove", 0.4), { kind: "fade" });
      draw(parts.links[2], time, cue("lands", 0.35), { duration: 0.35 });
      show("sync-dot", time, cue("lands", 0.65));

      show("film", time, cue("frames", -0.3), { kind: "rise" });
      show("voice-pill", time, cue("ffmpeg", 0.2));
      show("ffmpeg", time, cue("ffmpeg"));
      parts.feeds.forEach((feed, index) => draw(feed, time, cue(index === 1 ? "music" : "ffmpeg", 0.2 + index * 0.1), { duration: 0.4 }));
      show("music", time, cue("music", -0.2));
      draw(parts.toOutput, time, cue("checks", -0.6), { duration: 0.7 });

      show("mp4-card", time, cue("checks", -0.1), { kind: "rise" });
      ["checkLength", "checkLoud", "checkCaption"].forEach((name, index) => show(parts.checks[index], time, cue(name)));
      show("limit-card", time, cue("limit"), { kind: "rise" });
      parts.cross.style.opacity = time >= cue("hear") ? 1 : 0;
    }

    return {
      build(api) {
        parts = { ...buildVoice(api), ...buildSync(api), ...buildRender(api), ...buildOutput(api) };
      },
      render,
    };
  })(),
);
