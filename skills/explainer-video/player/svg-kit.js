// Drawing and animation helpers shared by every explainer world. Loaded as a plain browser script before player.js.
window.SvgKit = (() => {
  /** Colour roles from the theme (theme.json), plus white. Scenes use roles, never hex values, so any theme fits. */
  const COLORS = { white: "#ffffff", ...window.THEME.colors };

  function createKit(root) {
    function el(tag, attributes, parent = root, content) {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [name, attribute] of Object.entries(attributes)) node.setAttribute(name, attribute);
      if (content !== undefined) node.textContent = content;
      parent.appendChild(node);
      return node;
    }
    const group = (id, parent = root) => el("g", { id }, parent);
    const text = (
      parent,
      x,
      y,
      content,
      { size = 34, weight = 600, fill = COLORS.ink, anchor = "start", cls = "" } = {},
    ) =>
      el(
        "text",
        { x, y, "font-size": size, "font-weight": weight, fill, "text-anchor": anchor, class: cls },
        parent,
        content,
      );
    const rect = (
      parent,
      x,
      y,
      width,
      height,
      { fill = COLORS.card, stroke = COLORS.ink, radius = 22, line = 5 } = {},
    ) => el("rect", { x, y, width, height, rx: radius, fill, stroke, "stroke-width": line }, parent);
    const circle = (parent, cx, cy, r, fill, { stroke = COLORS.ink, line = 4 } = {}) =>
      el("circle", { cx, cy, r, fill, stroke, "stroke-width": line }, parent);
    /** An open stroke, such as a cross or bracket. */
    const stroke = (parent, d, color, width = 8) =>
      el("path", { d, fill: "none", stroke: color, "stroke-width": width, "stroke-linecap": "round" }, parent);
    /** A stroke that draws itself with draw(); its arrowhead appears once the line is nearly drawn. */
    function drawn(parent, d, { color = COLORS.highlight, width = 8, arrow = true } = {}) {
      const path = stroke(parent, d, color, width);
      for (const [name, value] of Object.entries({
        pathLength: 1,
        "stroke-dasharray": "1 1",
        "stroke-dashoffset": 1,
      })) {
        path.setAttribute(name, value);
      }
      if (arrow) path.dataset.marker = "url(#arrow-highlight)";
      return path;
    }
    function pill(parent, x, y, content, { fill = COLORS.ink, color = COLORS.card, size = 28 } = {}) {
      const width = content.length * size * 0.62 + 44;
      rect(parent, x, y, width, size + 26, { fill, stroke: "none", radius: (size + 26) / 2 });
      text(parent, x + width / 2, y + size + 6, content, { size, weight: 700, fill: color, anchor: "middle" });
    }
    /** A database table drawn as a card: coloured header, one monospace row per field, each row in a `.row-bg`. */
    function slab(id, x, y, width, title, headerFill, headerText, rows) {
      const slabGroup = group(id);
      rect(slabGroup, x, y, width, 70 + rows.length * 54, { radius: 18 });
      const header = `M${x},${y + 70} v-52 a18,18 0 0 1 18,-18 h${width - 36} a18,18 0 0 1 18,18 v52 z`;
      el("path", { d: header, fill: headerFill, stroke: COLORS.ink, "stroke-width": 5 }, slabGroup);
      text(slabGroup, x + 22, y + 48, title, { size: 34, weight: 700, fill: headerText, cls: "mono" });
      const rowY = (index) => y + 70 + index * 54;
      rows.forEach((row, index) => {
        const rowGroup = group(`${id}-row-${index}`, slabGroup);
        rect(rowGroup, x + 6, rowY(index) + 4, width - 12, 46, { fill: "transparent", stroke: "none", radius: 10 });
        rowGroup.firstChild.classList.add("row-bg");
        text(rowGroup, x + 22, rowY(index) + 37, row, { size: 27, weight: 500, cls: "mono" });
        if (index > 0) stroke(slabGroup, `M${x + 14},${rowY(index)} H${x + width - 14}`, COLORS.rule, 2);
      });
      return { group: slabGroup, x, y, height: 70 + rows.length * 54, rowY: (index) => rowY(index) + 27 };
    }
    return { el, group, text, rect, circle, stroke, drawn, pill, slab };
  }

  const clamp = (amount) => Math.min(1, Math.max(0, amount));
  const easeInOut = (amount) => (amount < 0.5 ? 4 * amount ** 3 : 1 - (-2 * amount + 2) ** 3 / 2);
  const backOut = (amount) => 1 + 2.4 * (amount - 1) ** 3 + 1.4 * (amount - 1) ** 2;
  const progress = (time, start, duration = 0.5) => easeInOut(clamp((time - start) / duration));

  /** Fades an element (or id) in at `start` by pop, rise or fade, and out at `end`. */
  function show(node, time, start, { end = Number.POSITIVE_INFINITY, kind = "pop", duration = 0.45 } = {}) {
    const target = typeof node === "string" ? document.getElementById(node) : node;
    const enter = clamp((time - start) / duration);
    target.style.opacity = enter * (1 - clamp((time - end) / 0.4));
    target.style.transformBox = "fill-box";
    target.style.transformOrigin = "center";
    if (kind === "pop") target.style.transform = `scale(${enter < 1 ? 0.6 + 0.4 * backOut(enter) : 1})`;
    if (kind === "rise") target.style.transform = `translateY(${(1 - easeInOut(enter)) * 60}px)`;
  }

  /** Draws a `drawn` path from `start`, or erases it from `eraseAt`. */
  function draw(path, time, start, { duration = 0.6, eraseAt = Number.POSITIVE_INFINITY } = {}) {
    const visible = progress(time, start, duration) * (1 - progress(time, eraseAt, 0.4));
    path.setAttribute("stroke-dashoffset", 1 - visible);
    path.style.opacity = visible > 0.01 ? 1 : 0;
    path.setAttribute(
      "marker-end",
      path.dataset.marker && visible > 0.9 && time < eraseAt ? path.dataset.marker : "none",
    );
  }

  return { COLORS, createKit, clamp, easeInOut, backOut, progress, show, draw };
})();
