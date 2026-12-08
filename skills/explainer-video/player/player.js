// Plays a storyboard: resolves cues, moves the camera, shows captions, callouts and the end card, and runs each scene's
// render hook. render.mjs drives it frame by frame through window.renderAt(t) once window.playerReady resolves.
(() => {
  const { createKit, clamp, easeInOut, backOut } = window.SvgKit;
  const storyboard = window.STORYBOARD;
  const { sentences, totalDuration } = storyboard;
  const camera = document.getElementById("camera");
  const scenes = [];

  const normaliseWord = (word) => word.toLowerCase().replace(/[^a-z0-9]/g, "");

  /** A cue is the start of a sentence, or of a word in it, plus an optional offset in seconds. */
  function resolveCue(name, { sentence: sentenceId, word, offset = 0 }) {
    const sentence = sentences.find((entry) => entry.id === sentenceId);
    const match = word ? sentence?.words.find((entry) => normaliseWord(entry.word) === normaliseWord(word)) : sentence;
    if (!match) throw new Error(`Cue "${name}": no ${word ? `word "${word}" in ` : ""}sentence "${sentenceId}"`);
    return match.start + offset;
  }

  const cue = { start: 0, end: totalDuration };
  for (const [name, spec] of Object.entries(storyboard.cues)) cue[name] = resolveCue(name, spec);
  const cueTime = (name, offset = 0) => {
    if (cue[name] === undefined) throw new Error(`Unknown cue "${name}"`);
    return cue[name] + offset;
  };

  const cameraKeys = storyboard.camera.map((key) => ({ ...key, time: cueTime(key.cue, key.offset) }));
  function cameraAt(time) {
    const nextIndex = cameraKeys.findIndex((key) => key.time > time);
    if (nextIndex === 0) return cameraKeys[0];
    if (nextIndex === -1) return cameraKeys.at(-1);
    const from = cameraKeys[nextIndex - 1];
    const to = cameraKeys[nextIndex];
    const mix = easeInOut((time - from.time) / (to.time - from.time));
    return { x: from.x + (to.x - from.x) * mix, y: from.y + (to.y - from.y) * mix, s: from.s + (to.s - from.s) * mix };
  }

  // Captions show one or two words at a time, breaking at punctuation, like the reference style.
  const captionChunks = sentences.flatMap((sentence) => {
    const chunks = [];
    let current = [];
    sentence.words.forEach((word, index) => {
      current.push(word);
      const text = current.map((entry) => entry.word).join(" ");
      if (
        /[,.?!]$/.test(word.word) ||
        current.length === 2 ||
        text.length > 14 ||
        index === sentence.words.length - 1
      ) {
        chunks.push(current);
        current = [];
      }
    });
    return chunks.map((words, index) => ({
      text: words.map((entry) => entry.word.replace(/[,.!]$/, "")).join(" "),
      start: words[0].start,
      end: index < chunks.length - 1 ? chunks[index + 1][0].start : sentence.start + sentence.duration + 0.15,
      scene: sentence.scene,
    }));
  });

  const callouts = storyboard.callouts.map((callout) => ({
    ...callout,
    start: cueTime(callout.cue, callout.offset),
    hold: callout.hold ?? 1.7,
  }));
  const captionNode = document.getElementById("caption");
  const calloutNode = document.getElementById("callout");
  const dimNode = document.getElementById("dim");
  const endCardNode = document.getElementById("end-card");
  const endCard = storyboard.endCard;
  endCardNode.querySelector("h1").textContent = endCard.title;
  const logo = endCardNode.querySelector("img");
  if (window.THEME.logo) logo.src = window.THEME.logo;
  else logo.remove();
  endCardNode.querySelector(".pills").innerHTML = endCard.pills
    .map(([text, tone]) => `<span class="pill ${tone}">${text}</span>`)
    .join("");

  function overlay(html, top) {
    const card = document.createElement("div");
    card.className = "overlay-card";
    card.style.top = `${top}px`;
    card.innerHTML = html;
    document.getElementById("overlays").appendChild(card);
    return card;
  }

  let dimLevel = 0;
  const api = {
    ...window.SvgKit,
    ...createKit(camera),
    camera,
    cue: cueTime,
    overlay,
    dim: (level) => {
      dimLevel = Math.max(dimLevel, level);
    },
  };

  function renderAt(time) {
    const view = cameraAt(time);
    camera.setAttribute("transform", `translate(${540 - view.x * view.s},${960 - view.y * view.s}) scale(${view.s})`);
    dimLevel = 0;
    for (const scene of scenes) scene.render(time, api);
    dimNode.style.opacity = dimLevel;
    window.SvgKit.show(endCardNode, time, cueTime(endCard.cue, endCard.offset), { duration: 0.6 });

    const callout = callouts.find((entry) => time >= entry.start && time < entry.start + entry.hold);
    if (callout) {
      const age = time - callout.start;
      calloutNode.textContent = callout.text;
      calloutNode.className = callout.alert ? "alert" : "";
      calloutNode.style.top = `${callout.top}px`;
      calloutNode.style.opacity = clamp(age / 0.12) * (1 - clamp((age - callout.hold + 0.3) / 0.3));
      calloutNode.style.transform = `rotate(-4deg) scale(${age < 0.35 ? 0.5 + 0.5 * backOut(age / 0.35) : 1})`;
    } else calloutNode.style.opacity = 0;

    const chunk = captionChunks.find((entry) => time >= entry.start && time < entry.end);
    if (chunk) {
      const age = time - chunk.start;
      captionNode.textContent = chunk.text;
      captionNode.style.top = `${storyboard.captionTop[chunk.scene]}px`;
      captionNode.style.opacity = 1;
      captionNode.style.transform = `scale(${age < 0.12 ? 0.85 + 0.15 * (age / 0.12) : 1})`;
    } else captionNode.style.opacity = 0;
  }

  const loadScript = (source) =>
    new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = source;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`Could not load ${source}`));
      document.body.appendChild(script);
    });

  window.defineScene = (scene) => scenes.push(scene);
  window.renderAt = renderAt;
  window.playerReady = (async () => {
    for (const source of storyboard.scenes) await loadScript(source);
    for (const scene of scenes) scene.build(api);
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode()));
    renderAt(0);
  })();
})();
