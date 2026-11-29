/* charts.js — small interactive charts for essays.
 *
 * Markup: <figure class="plate chart" data-chart="NAME"><div class="chart-box" style="aspect-ratio: 3 / 2"></div></figure>
 * Each chart is drawn as SVG at the box's real width, in the page's own colours (CSS variables, so it follows
 * light and dark), and redrawn when the width changes. The box's aspect ratio is set in the markup, so the
 * figure's height is known before anything is drawn and the margin layout (wide.js) never has to wait.
 * Move the pointer (or a finger) across a chart to read it.
 *
 * To add a chart: write a function in CHARTS that takes (box, width, height) and draws into box.
 */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }

  /* A smooth line through the points that never overshoots them (monotone cubic, Fritsch–Carlson). */
  function smooth(pts) {
    var n = pts.length, d = [], m = [], i;
    if (n < 3) return pts.map(function (p, j) { return (j ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("");
    for (i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    m.push(d[0]);
    for (i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
    m.push(d[n - 2]);
    for (i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      var a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { var t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    var out = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
    for (i = 0; i < n - 1; i++) {
      var h = (pts[i + 1][0] - pts[i][0]) / 3;
      out += "C" + (pts[i][0] + h).toFixed(1) + " " + (pts[i][1] + m[i] * h).toFixed(1) + " " +
        (pts[i + 1][0] - h).toFixed(1) + " " + (pts[i + 1][1] - m[i + 1] * h).toFixed(1) + " " +
        pts[i + 1][0].toFixed(1) + " " + pts[i + 1][1].toFixed(1);
    }
    return out;
  }

  function between(pts, x) {   // straight-line value between known points
    for (var i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
      var a = pts[i - 1], b = pts[i];
      return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    }
    return pts[pts.length - 1][1];
  }

  var CHARTS = {};

  /* ------------------------------------------------------------------------------------------------
   * GDP since 1970, world and United States, as growth over the 1970 level.
   * Real GDP in international-$ at 2021 prices, millions. Our World in Data: World Bank from 1990; before
   * that the world has figures for 1970 and 1980 only, and the US is carried back from 1990 with the
   * Maddison Project's growth rates (OWID's own method). 2026 = 2025 grown by the IMF's October 2026
   * projections (world 3.1%, US 2.3%).
   * ---------------------------------------------------------------------------------------------- */
  var WORLD = { 1970: 30463493, 1980: 44403660, 1990: 59746507, 1991: 60258490, 1992: 61053199, 1993: 61978794, 1994: 63652015,
    1995: 65638272, 1996: 68072957, 1997: 70778368, 1998: 72514572, 1999: 75129461, 2000: 78748266, 2001: 80651158, 2002: 82913446,
    2003: 85953247, 2004: 90382277, 2005: 94536020, 2006: 99458128, 2007: 104664529, 2008: 107616102, 2009: 106900394,
    2010: 112369775, 2011: 116779323, 2012: 120457640, 2013: 124396249, 2014: 128707260, 2015: 132979475, 2016: 137269734,
    2017: 142488809, 2018: 147685397, 2019: 152051968, 2020: 147750739, 2021: 157405904, 2022: 163140045, 2023: 168473707,
    2024: 174159722, 2025: 180028791 };
  var US = { 1990: 11079320, 1991: 11067319, 1992: 11457165, 1993: 11772443, 1994: 12246758, 1995: 12575513, 1996: 13049959,
    1997: 13630307, 1998: 14241372, 1999: 14923309, 2000: 15531820, 2001: 15680233, 2002: 15946867, 2003: 16392678, 2004: 17023431,
    2005: 17616451, 2006: 18106988, 2007: 18469826, 2008: 18490806, 2009: 18014390, 2010: 18499913, 2011: 18789327, 2012: 19219436,
    2013: 19626471, 2014: 20121807, 2015: 20714505, 2016: 21091396, 2017: 21609742, 2018: 22250797, 2019: 22825718, 2020: 22350629,
    2021: 23725645, 2022: 24324531, 2023: 25038301, 2024: 25737668, 2025: 26293957 };
  var MADDISON_US = { 1970: 4912636, 1971: 5065682, 1972: 5334297, 1973: 5637203, 1974: 5621366, 1975: 5605795, 1976: 5899591,
    1977: 6166912, 1978: 6518624, 1979: 6740172, 1980: 6743208, 1981: 6911865, 1982: 6782206, 1983: 7066237, 1984: 7581108,
    1985: 7874872, 1986: 8146028, 1987: 8432567, 1988: 8787203, 1989: 9091292, 1990: 9250378 };
  (function () {
    for (var y = 1970; y < 1990; y++) US[y] = US[1990] * MADDISON_US[y] / MADDISON_US[1990];
    WORLD[2026] = WORLD[2025] * 1.031;
    US[2026] = US[2025] * 1.023;
  })();
  function growth(series) {     // [[year, % over 1970], ...]
    return Object.keys(series).map(Number).sort(function (a, b) { return a - b; })
      .map(function (y) { return [y, (series[y] / series[1970] - 1) * 100]; });
  }
  var pct = function (v) { return "+" + Math.round(v) + "%"; };

  /* vacuum: the same two lines under a tall empty sky, for "how much is left to fill" */
  function gdp(box, W, H, vacuum) {
    var world = growth(WORLD), us = growth(US);
    var FIRST = 1970, LAST = 2026, YMAX = vacuum ? 2400 : 600;
    var narrow = W < 380;
    var m = { t: 8, r: narrow ? 54 : 96, b: 40, l: 44 };
    var pw = W - m.l - m.r, ph = H - m.t - m.b;
    var x = function (yr) { return m.l + (yr - FIRST) / (LAST - FIRST) * pw; };
    var y = function (v) { return m.t + ph - v / YMAX * ph; };
    var svg = el("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img",
      "aria-label": "Line chart of GDP growth since 1970, adjusted for inflation. By 2026 world GDP is up about 509% and United States GDP about 357%." }, box);

    // faint grid, a few labels
    (vacuum ? [0] : [0, 200, 400, 600]).forEach(function (v) {
      el("line", { x1: m.l, x2: m.l + pw, y1: y(v), y2: y(v), class: "c-grid" }, svg);
      el("text", { x: m.l - 6, y: y(v) + 3.5, "text-anchor": "end" }, svg, v ? "+" + v + "%" : "0");
    });
    var ticks = (narrow ? [1970, 2000] : [1970, 1990, 2010]).map(function (t) {
      return el("text", { x: x(t), y: m.t + ph + 15, "text-anchor": t === FIRST ? "start" : "middle" }, svg, t);
    });
    var endTick = el("text", { x: x(LAST), y: m.t + ph + 15, "text-anchor": "middle" }, svg, LAST);

    if (vacuum) {
      var size = Math.max(22, Math.min(46, pw / 7.5));
      el("text", { x: m.l + pw / 2 + size * 0.2, y: m.t + ph * 0.42, "text-anchor": "middle", class: "c-vacuum", style: "font-size:" + size + "px" }, svg, "VACUUM");
    }
    // the two milk aisles, in the empty corner the rising lines leave
    var th = Math.min(ph * 0.4, pw * 0.26), tx = m.l + 8;
    (vacuum ? [] : [["milk-1970s-thumb.jpg", 319 / 360, "1970s"], ["milk-2026-thumb.jpg", 360 / 270, "2026"]]).forEach(function (p, i) {
      var w = th * p[1], id = "c-clip-" + i + "-" + Math.round(W);
      var cp = el("clipPath", { id: id }, svg);
      el("rect", { x: tx, y: m.t + 6, width: w, height: th, rx: 4 }, cp);
      el("image", { href: "/images/matsnum-opus/" + p[0], x: tx, y: m.t + 6, width: w, height: th,
        preserveAspectRatio: "xMidYMid slice", "clip-path": "url(#" + id + ")" }, svg);
      el("text", { x: tx, y: m.t + 6 + th + 12 }, svg, p[2]);
      tx += w + 8;
    });

    // lines: smooth, solid to 2025, dashed for the projected year
    [[world, "c-a"], [us, "c-b"]].forEach(function (s) {
      var pts = s[0].map(function (p) { return [x(p[0]), y(p[1])]; });
      el("path", { d: smooth(pts.slice(0, -1)), class: "c-line " + s[1] }, svg);
      el("path", { d: "M" + pts[pts.length - 2].join(" ") + "L" + pts[pts.length - 1].join(" "), class: "c-line c-dash " + s[1] }, svg);
    });
    var labels = [[world, "c-a", "World", -11], [us, "c-b", narrow ? "US" : "United States", 9]].map(function (s) {
      var end = s[0][s[0].length - 1];
      var g = el("g", {}, svg), nudge = vacuum ? s[3] : 0;   // under the tall sky the two ends sit close: part their labels
      el("circle", { cx: x(end[0]), cy: y(end[1]), r: 3.5, class: "c-dot " + s[1] }, g);
      el("text", { x: x(end[0]) + 8, y: y(end[1]) - 1 + nudge, class: "c-name" }, g, s[2]);
      el("text", { x: x(end[0]) + 8, y: y(end[1]) + 12 + nudge, class: "c-val" }, g, pct(end[1]));
      return g;
    });

    // the shelf: one carton per 1970-sized world economy, a new kind each time
    var shelfY = m.t + ph + 22, cw = Math.max(8, Math.min(13, pw / 26)), chh = cw * 1.25;
    var shelf = el("g", {}, svg), shelfClip = el("clipPath", { id: "c-shelf-" + Math.round(W) }, svg);
    var shelfRect = el("rect", { x: m.l, y: shelfY - 2, width: 0, height: chh + 4 }, shelfClip);
    shelf.setAttribute("clip-path", "url(#c-shelf-" + Math.round(W) + ")");
    for (var i = 0; i < 7; i++) {
      var cx = m.l + i * (cw + 4);
      el("path", { d: "M" + cx + " " + (shelfY + chh) + "V" + (shelfY + chh * 0.3) + "L" + (cx + cw / 2) + " " + shelfY +
        "L" + (cx + cw) + " " + (shelfY + chh * 0.3) + "V" + (shelfY + chh) + "Z", class: "c-carton c-k" + i }, shelf);
    }
    var times = el("text", { y: shelfY + chh - 1, class: "c-val" }, svg);
    function stock(mult) {
      var whole = Math.floor(mult), wpx = whole * (cw + 4) + (mult - whole) * cw;
      shelfRect.setAttribute("width", wpx);
      times.setAttribute("x", m.l + wpx + 7);
      times.textContent = "×" + mult.toFixed(1);
    }
    stock(WORLD[LAST] / WORLD[FIRST]);

    // reading it: a hairline at the pointer's year, a dot and a figure on each line
    var hair = el("line", { y1: m.t, y2: m.t + ph, class: "c-hair", opacity: 0 }, svg);
    var marks = [["c-a", world], ["c-b", us]].map(function (s) {
      return { dot: el("circle", { r: 3.5, class: "c-dot " + s[0], opacity: 0 }, svg),
        val: el("text", { class: "c-val c-read", opacity: 0 }, svg), pts: s[1] };
    });
    var yearText = el("text", { y: m.t + ph + 15, "text-anchor": "middle", class: "c-name", opacity: 0 }, svg);
    var hit = el("rect", { x: m.l - 4, y: m.t, width: pw + 8, height: ph + 20, fill: "transparent" }, svg);
    function read(ev) {
      var r = svg.getBoundingClientRect();
      var yr = Math.round(FIRST + (ev.clientX - r.left - m.l) / pw * (LAST - FIRST));
      yr = Math.max(FIRST, Math.min(LAST, yr));
      var px = x(yr), flip = px > m.l + pw * 0.7;
      hair.setAttribute("x1", px); hair.setAttribute("x2", px); hair.setAttribute("opacity", 1);
      var vals = marks.map(function (k) { return between(k.pts, yr); });
      var apart = Math.abs(y(vals[0]) - y(vals[1])) < 13 ? (vals[0] >= vals[1] ? [-7, 13] : [13, -7]) : [4, 4];
      marks.forEach(function (k, j) {
        k.dot.setAttribute("cx", px); k.dot.setAttribute("cy", y(vals[j])); k.dot.setAttribute("opacity", 1);
        k.val.setAttribute("x", px + (flip ? -8 : 8)); k.val.setAttribute("y", y(vals[j]) + apart[j]);
        k.val.setAttribute("text-anchor", flip ? "end" : "start");
        // the world has only decade figures before 1990: between them the reading is a straight-line estimate
        k.val.textContent = (k.pts === world && !(yr in WORLD) ? "~" : "") + pct(vals[j]); k.val.setAttribute("opacity", 1);
      });
      yearText.setAttribute("x", Math.max(m.l + 14, Math.min(m.l + pw - 2, px)));
      yearText.textContent = yr + (yr === LAST ? "*" : "");
      yearText.setAttribute("opacity", 1);
      ticks.concat([endTick]).forEach(function (t) { t.setAttribute("opacity", 0); });
      labels.forEach(function (g) { g.setAttribute("opacity", flip ? 0.25 : 1); });
      stock(between(world, yr) / 100 + 1);
    }
    function rest() {
      [hair, yearText].concat(marks.map(function (k) { return k.dot; }), marks.map(function (k) { return k.val; }))
        .forEach(function (n) { n.setAttribute("opacity", 0); });
      ticks.concat([endTick]).forEach(function (t) { t.setAttribute("opacity", 1); });
      labels.forEach(function (g) { g.setAttribute("opacity", 1); });
      stock(WORLD[LAST] / WORLD[FIRST]);
    }
    hit.addEventListener("pointermove", read);
    hit.addEventListener("pointerdown", read);
    hit.addEventListener("pointerleave", rest);
    hit.addEventListener("pointercancel", rest);
  }
  CHARTS["gdp-since-1970"] = function (box, W, H) { gdp(box, W, H, false); };
  CHARTS["gdp-vacuum"] = function (box, W, H) { gdp(box, W, H, true); };

  /* ------------------------------------------------------------------------------------------------
   * Gen Z: richer than earlier generations at the same age, and more of them say life seems meaningless.
   * Net worth: median, households under 35, 2025 dollars (Federal Reserve, Survey of Consumer Finances).
   * Meaning: US high school seniors agreeing that "life often seems meaningless" (Monitoring the Future,
   * read from secondary write-ups, so each figure is good to a few points).
   * ---------------------------------------------------------------------------------------------- */
  var GENZ = [
    { title: "Median net worth, households under 35", unit: "2025 dollars", max: 40, bars: [
      { v: 21, label: "$21K", who: "Boomers", when: "1989", note: "households under 35 in 1989" },
      { v: 21, label: "$21K", who: "Gen X", when: "2001", note: "households under 35 in 2001" },
      { v: 15, label: "$15K", who: "Millennials", when: "2016", note: "households under 35 in 2016" },
      { v: 33, label: "$33K", who: "Gen Z era", when: "2025", z: 1, note: "2025’s under-35s include millennials born 1991–96" }] },
    { title: "Say “life often seems meaningless”", unit: "US high school seniors", max: 32, bars: [
      { v: 12, label: "~12%", who: "Millennials", when: "class of 2011", note: "class of 2011" },
      { v: 20, label: "~20%", who: "Gen Z", when: "class of 2019", z: 1, note: "class of 2019, the last before Covid" },
      { v: 26, label: "~26%", who: "Gen Z", when: "class of 2021", z: 1, note: "class of 2021, the peak (boys 23%, girls 29%)" }] }
  ];

  CHARTS["genz-wealth-meaning"] = function (box, W, H) {
    var svg = el("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img",
      "aria-label": "Two bar charts. Median net worth of households under 35, in 2025 dollars: 21 thousand in 1989, 21 thousand in 2001, " +
        "15 thousand in 2016, 33 thousand in 2025. Share of high school seniors who say life often seems meaningless: " +
        "about 12 percent in 2011, 20 percent in 2019, 26 percent in 2021." }, box);
    var gap = 22, half = (H - gap) / 2, small = W < 340;
    GENZ.forEach(function (panel, pi) {
      var top = pi * (half + gap), headH = 50, footH = 30, plotH = half - headH - footH;
      el("text", { x: 0, y: top + 14, class: "c-name" }, svg, panel.title);
      var sub = el("text", { x: 0, y: top + 29 }, svg, panel.unit);
      var base = top + headH + plotH;
      var slot = W / 4, bw = Math.min(64, slot * 0.62);
      el("line", { x1: 0, x2: slot * panel.bars.length, y1: base, y2: base, class: "c-grid" }, svg);
      var groups = panel.bars.map(function (b, i) {
        var cx = slot * i + slot / 2, bh = b.v / panel.max * plotH;
        var g = el("g", { class: "c-bar" + (b.z ? " c-z" : ""), tabindex: 0, role: "img", "aria-label": b.who + ", " + b.when + ": " + b.label }, svg);
        el("rect", { x: slot * i, y: top + headH - 14, width: slot, height: plotH + footH + 14, fill: "transparent" }, g);
        el("rect", { x: cx - bw / 2, y: base - bh, width: bw, height: bh, rx: 3, class: "c-fill" }, g);
        el("text", { x: cx, y: base - bh - 6, "text-anchor": "middle", class: "c-name" }, g, b.label);
        el("text", { x: cx, y: base + 14, "text-anchor": "middle", class: "c-who" }, g, small && b.who === "Millennials" ? "Millenn." : b.who);
        el("text", { x: cx, y: base + 26, "text-anchor": "middle" }, g, b.when);
        function on() { groups.forEach(function (o) { o.classList.toggle("c-dim", o !== g); }); sub.textContent = b.note; sub.setAttribute("class", "c-note"); }
        function off() { groups.forEach(function (o) { o.classList.remove("c-dim"); }); sub.textContent = panel.unit; sub.removeAttribute("class"); }
        g.addEventListener("pointerenter", on); g.addEventListener("pointerdown", on); g.addEventListener("focus", on);
        g.addEventListener("pointerleave", off); g.addEventListener("blur", off);
        return g;
      });
    });
  };

  /* ---- draw each chart at its box's width; draw again when that width changes ---- */
  function draw(fig) {
    var box = fig.querySelector(".chart-box"), fn = CHARTS[fig.dataset.chart];
    if (!box || !fn) return;
    var W = Math.round(box.clientWidth);
    if (!W || box._w === W) return;
    box._w = W;
    box.textContent = "";                       // the SVG is laid over the box, so the box's own ratio sets the height
    fn(box, W, Math.round(box.clientHeight));
  }
  function boot() {
    document.querySelectorAll("figure.plate.chart[data-chart]").forEach(function (fig) {
      draw(fig);
      if (window.ResizeObserver) new ResizeObserver(function () { draw(fig); }).observe(fig.querySelector(".chart-box"));
      else window.addEventListener("resize", function () { draw(fig); });
    });
  }
  if (document.readyState === "loading" && !document.querySelector("figure.plate.chart")) document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
