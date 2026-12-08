// How-it-works example, scenes 1, 2 and 5: the bands, the hook (code becomes a video), the storyboard, and the theme.
// World: repo band y < 1150, skill band 1150-3450, output band below; main column x 0-1080, right column 1080-2160.
// Every colour is a theme role, so the example renders in any theme.
window.defineScene(
  (() => {
    let parts;

    function buildBands({ el, group, stroke, pill, COLORS }) {
      const bands = group("bands");
      el("rect", { x: -2000, y: -2000, width: 6200, height: 3150, fill: COLORS.surface }, bands);
      el("rect", { x: -2000, y: 1150, width: 6200, height: 2300, fill: COLORS.primary }, bands);
      el("rect", { x: -2000, y: 3450, width: 6200, height: 3000, fill: COLORS.ink }, bands);
      for (let stripe = 0; stripe < 6; stripe += 1) {
        el("path", { d: `M-2000,${1260 + stripe * 360} H4200`, stroke: COLORS.white, "stroke-opacity": 0.1, "stroke-width": 16 }, bands);
      }
      for (let stripe = 0; stripe < 6; stripe += 1) {
        el("path", { d: `M-2000,${3560 + stripe * 230} q 1500,${stripe % 2 ? 40 : -40} 3100,0 t 3100,0`, fill: "none", stroke: COLORS.white, "stroke-opacity": 0.08, "stroke-width": 18 }, bands);
      }
      stroke(bands, "M-2000,1150 H4200 M-2000,3450 H4200", COLORS.ink, 6);
      pill(bands, 60, 60, "YOUR REPO");
      pill(bands, 1140, 60, "YOUR REPO");
      pill(bands, 60, 1180, "THE SKILL", { fill: COLORS.card, color: COLORS.ink });
      pill(bands, 60, 3480, "OUTPUT", { fill: COLORS.surface, color: COLORS.ink });
    }

    function buildHook({ group, text, rect, stroke, drawn, camera, COLORS }) {
      const code = group("code-card");
      rect(code, 60, 160, 470, 400, { radius: 24, line: 6 });
      rect(code, 60, 160, 470, 70, { fill: COLORS.ink, stroke: "none", radius: 24 });
      rect(code, 60, 200, 470, 30, { fill: COLORS.ink, stroke: "none", radius: 0 });
      text(code, 90, 208, "src/feature.ts", { size: 30, fill: COLORS.card, cls: "mono" });
      const codeLines = [
        [300, 260],
        [330, 330],
        [270, 220],
        [360, 300],
        [300, 180],
      ].map(([y, width], index) => {
        const line = stroke(code, `M100,${y + index * 46} h${width}`, COLORS.rule, 18);
        return line;
      });
      const toVideo = drawn(camera, "M540,360 C 580,360 590,420 620,420");

      const video = group("video-frame");
      rect(video, 640, 140, 340, 600, { fill: COLORS.ink, radius: 36, line: 6 });
      rect(video, 665, 180, 290, 520, { fill: COLORS.background, stroke: "none", radius: 20 });
      rect(video, 690, 240, 240, 130, { fill: COLORS.card, radius: 14, line: 4 });
      rect(video, 690, 400, 110, 90, { fill: COLORS.highlight, radius: 14, line: 4 });
      rect(video, 820, 400, 110, 90, { fill: COLORS.primary, radius: 14, line: 4 });
      text(video, 810, 640, "one minute", { size: 30, weight: 800, anchor: "middle", cls: "display" });

      const storyboard = group("storyboard-card");
      rect(storyboard, 60, 790, 960, 320, { radius: 24, line: 6 });
      text(storyboard, 90, 850, "storyboard.json", { size: 34, cls: "mono" });
      const sentenceRows = ["“Kokoro speaks each sentence…”", "“Cues tie each animation…”"].map((sentence, index) => {
        const row = group(`sentence-row-${index}`, storyboard);
        rect(row, 90, 880 + index * 70, 640, 56, { fill: COLORS.pale, stroke: COLORS.rule, radius: 12, line: 3 });
        text(row, 110, 918 + index * 70, sentence, { size: 27, weight: 600 });
        return row;
      });
      const chips = [
        ["cues", 760, 880],
        ["camera", 760, 950],
        ["scene-*.js", 90, 1030],
        ["callouts", 330, 1030],
      ].map(([label, x, y], index) => {
        const chip = group(`chip-${index}`, storyboard);
        rect(chip, x, y, label.length * 18 + 50, 56, { fill: COLORS.highlightSoft, stroke: COLORS.ink, radius: 28, line: 4 });
        text(chip, x + 25, y + 38, label, { size: 27, cls: "mono" });
        return chip;
      });
      return { codeLines, toVideo, sentenceRows, chips };
    }

    function buildTheme({ group, text, rect, circle, COLORS }) {
      const folder = group("theme-folder");
      rect(folder, 1140, 170, 920, 470, { radius: 24, line: 6 });
      text(folder, 1170, 235, "themes/your-theme/", { size: 34, cls: "mono" });
      [
        ["theme.json", "colours · fonts · logo · voice"],
        ["style.md", "how scenes should look"],
      ].forEach(([file, about], index) => {
        const row = group(`theme-file-${index}`, folder);
        rect(row, 1170, 270 + index * 90, 860, 72, { fill: COLORS.pale, stroke: COLORS.rule, radius: 14, line: 3 });
        text(row, 1195, 316 + index * 90, file, { size: 30, cls: "mono" });
        text(row, 2005, 316 + index * 90, about, { size: 27, weight: 500, fill: COLORS.muted, anchor: "end" });
      });
      const swatches = group("swatches", folder);
      ["primary", "highlight", "success", "danger", "surface", "ink"].forEach((role, index) => {
        circle(swatches, 1210 + index * 90, 520, 34, COLORS[role], { line: 5 });
      });
      text(swatches, 1770, 535, "Aa", { size: 64, anchor: "middle", cls: "display" });
      text(swatches, 1900, 535, "{ }", { size: 48, anchor: "middle", cls: "mono" });

      // The same frame in two looks: the theme's own roles, then the roles swapped light for dark.
      const looks = [
        ["look-light", 1140, COLORS.background, COLORS.card, COLORS.ink],
        ["look-dark", 1620, COLORS.ink, COLORS.primary, COLORS.card],
      ].map(([id, x, ground, cardFill, label]) => {
        const look = group(id);
        rect(look, x, 700, 440, 400, { fill: ground, radius: 28, line: 6 });
        rect(look, x + 40, 750, 360, 120, { fill: cardFill, stroke: label, radius: 16, line: 4 });
        rect(look, x + 40, 900, 170, 90, { fill: COLORS.highlight, stroke: label, radius: 16, line: 4 });
        rect(look, x + 230, 900, 170, 90, { fill: COLORS.success, stroke: label, radius: 16, line: 4 });
        text(look, x + 220, 1060, "same video", { size: 30, weight: 800, fill: label, anchor: "middle", cls: "display" });
        return look;
      });
      return { looks };
    }

    function render(time, { show, draw, cue }) {
      show("code-card", time, cue("code"));
      parts.codeLines.forEach((line, index) => {
        line.setAttribute("stroke", time >= cue("realSource", index * 0.08) ? window.THEME.colors.highlight : window.THEME.colors.rule);
      });
      draw(parts.toVideo, time, cue("video", -0.3), { duration: 0.4 });
      show("video-frame", time, cue("video"));

      show("storyboard-card", time, cue("storyboard"), { kind: "rise" });
      parts.sentenceRows.forEach((row, index) => show(row, time, cue("sentenceBeat", index * 0.2)));
      ["cuesWord", "cameraWord", "sceneScripts", "sceneScripts"].forEach((name, index) =>
        show(parts.chips[index], time, cue(name, index === 3 ? 0.3 : 0)),
      );

      show("theme-folder", time, cue("themeFolder"));
      show("swatches", time, cue("colours"));
      show("look-light", time, cue("change"), { kind: "rise" });
      show("look-dark", time, cue("sameVideo"), { kind: "rise" });
    }

    return {
      build(api) {
        buildBands(api);
        parts = { ...buildHook(api), ...buildTheme(api) };
      },
      render,
    };
  })(),
);
