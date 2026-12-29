/* Site code. It knows nothing about any one system.
   Only the list of systems loads at first. A system's module.js loads when it is opened,
   and each image loads when it is needed. */
var HISTO = (function () {
  "use strict";
  var list = [], loaded = {}, stop = null, ticket = 0;
  var main = document.getElementById("main"), nav = document.getElementById("nav"), foot = document.getElementById("foot"), here = document.getElementById("stats");
  var MODES = [["questions", "Questions"], ["name", "Name it"], ["find", "Click on it"], ["pairs", "Look-alikes"], ["slides", "Slides"]];

  /* ---------- helpers ---------- */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    for (var k in attrs || {}) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    }
    [].slice.call(arguments, 2).flat().forEach(function (c) { if (c != null && c !== false) el.append(c); });
    return el;
  }
  function s(tag, attrs) {
    var el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in attrs || {}) el.setAttribute(k, attrs[k]);
    [].slice.call(arguments, 2).flat().forEach(function (c) { el.append(c); });
    return el;
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function src(id, key, small) { return "systems/" + id + "/img/" + (small ? "t/" : "") + key + ".webp"; }
  function preload(sys, item) {
    if (item && item.img) new Image().src = src(sys.id, item.img);
    if (item && item.a) [item.a, item.b].forEach(function (d) { new Image().src = src(d.sys || sys.id, d.img); });
  }
  function lower(t) { return /^([A-Z]{2}|Burkitt|Purkinje|Toxoplasma|Heinz|Perls|Peyer|Brunner|Gleason|Langhans|Hassall|Bowman|Kupffer|Councilman|H[eoü]r|Graves|Hashimoto|Leydig|Sertoli|Reed|Libman|Aschoff|Call|Type|CIN)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }

  /* ---------- saved progress ---------- */
  // Kept in this browser only. If storage is blocked, it lasts until the page closes.
  // histology-stats:   { system: { question id: [times seen, times right, last answer right] } }
  // histology-names:   the same, for the labels in Name it. Right means named at the first try.
  // histology-finds:   the same, for Click on it. Right means found at the first try.
  // histology-pairs:   the same, for Look-alikes
  // histology-session: { quiz: { order: [ids], at: position, missed: [ids], log: [answers so far] } }
  var STATS = "histology-stats", NAMES = "histology-names", FINDS = "histology-finds", ALIKE = "histology-pairs", SESSION = "histology-session", memory = {};
  function read(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return memory[k] || {}; } }
  function write(k, v) { memory[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked or full */ } }
  // The id comes from the text, so adding or moving questions does not mix up the results.
  function idOf(it) {
    var t = it.lead ? [it.img, it.stem, it.lead].join("|") : it.a ? ["pair", it.a.img, it.a.name, it.b.img, it.b.name].join("|") : it.spots ? ["find", it.img, it.name].join("|") : [it.img, it.name, JSON.stringify(it.box || it.at)].join("|"), n = 2166136261;
    for (var i = 0; i < t.length; i++) n = Math.imul(n ^ t.charCodeAt(i), 16777619);
    return (n >>> 0).toString(36);
  }
  function wrap(sys, items) { return items.map(function (it) { return { sys: sys, it: it, id: sys.id + "/" + idOf(it) }; }); }
  function named(sys) { return sys.cards.filter(function (c) { return c.name; }); }
  function finds(sys) { return sys.finds || []; }
  function pairs(sys) { return sys.pairs || []; }
  // Returns the result it replaced, so that an answer can be undone.
  function record(store, x, ok) {
    var all = read(store), k = x.id.split("/"), mine = all[k[0]] = all[k[0]] || {}, old = mine[k[1]] || null, r = old || [0, 0, 0];
    mine[k[1]] = [r[0] + 1, r[1] + (ok ? 1 : 0), ok ? 1 : 0];
    write(store, all);
    return old;
  }
  function restore(store, x, old) {
    var all = read(store), k = x.id.split("/"), mine = all[k[0]];
    if (!mine) return;
    if (old) mine[k[1]] = old; else delete mine[k[1]];
    write(store, all);
  }
  // Forget results for questions and labels that have been removed or changed.
  function prune(sys) { sweep(STATS, sys, sys.questions); sweep(NAMES, sys, named(sys)); sweep(FINDS, sys, finds(sys)); sweep(ALIKE, sys, pairs(sys)); }
  function sweep(store, sys, items) {
    var all = read(store), mine = all[sys.id], keep = {}, gone = false;
    if (!mine) return;
    items.forEach(function (q) { keep[idOf(q)] = true; });
    Object.keys(mine).forEach(function (k) { if (!keep[k]) { delete mine[k]; gone = true; } });
    if (gone) write(store, all);
  }
  // Right and weak both go by the latest answer to each question.
  function progress(id, store) {
    var mine = read(store || STATS)[id] || {}, keys = Object.keys(mine), right = keys.filter(function (k) { return mine[k][2]; }).length;
    return { done: keys.length, right: right, weak: keys.length - right };
  }
  function tally(p) { return p.done ? p.done + " done, " + Math.round(p.right / p.done * 100) + "% right" : "not started"; }

  /* ---------- checking a typed name ---------- */
  var NUMS = { i: "1", ii: "2", iii: "3", iv: "4", one: "1", two: "2", three: "3", four: "4" };
  function norm(t) {
    return t.toLowerCase().replace(/α/g, "alpha").replace(/β/g, "beta").normalize("NFD").replace(/[\u0300-\u036f'’]/g, "").replace(/\(.*?\)/g, " ")
      .replace(/[^a-z0-9]+/g, " ").replace(/\b(the|an|of)\b/g, " ").replace(/^\s*a\s(?!\s*cells?\s*$)/, " ").trim().split(/\s+/)
      .map(function (w) { return NUMS.hasOwnProperty(w) ? NUMS[w] : w; }).join(" ");
  }
  // How many slips turn one word into another. Two swapped letters count as one slip.
  function distance(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) {
      d[i] = [i];
      for (j = 1; j <= b.length; j++) {
        d[i][j] = !i ? j : Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }
  function has(t, w) { return (" " + t + " ").indexOf(" " + w + " ") > -1; }
  // Words, or parts of words, that must never be excused as typos of each other.
  var PAIRS = [["thick", "thin"], ["proximal", "distal"], ["afferent", "efferent"], ["ascending", "descending"], ["anterior", "posterior"], ["intima", "media"], ["low", "high"],
    ["micro", "macro"], ["inter", "intra"], ["hyper", "hypo"], ["external", "internal"], ["outer", "inner"], ["peri", "para"], ["blast", "clast"], ["itis", "osis"], ["ureter", "urethra"],
    ["arteriole", "artery"], ["venule", "vein"], ["papilla", "capilla"], ["monoblast", "myoblast"], ["glomerulosa", "glomerulus"], ["hepatoma", "teratoma"], ["monocyte", "podocyte"]];
  function names(c) { return [c.name].concat(c.also || []).map(norm); }
  function one(n) { return n.replace(/s$/, ""); }
  // Very short words and numbers must match exactly: B cells are not a typo of C cells.
  function slips(x, y) {
    if (one(x) === one(y)) return 0;
    var len = Math.min(x.length, y.length), d;
    if (len < 4 || /\d/.test(x + y)) return 99;
    d = distance(x, y);
    if (d > (len < 8 ? 1 : 2)) return 99;
    return PAIRS.some(function (p) { return p.some(function (w, i) { return y.indexOf(w) > -1 && distance(x, y.replace(w, p[1 - i])) < d; }); }) ? 99 : d;
  }
  function match(text, n) {
    var a = text.split(" "), b = n.split(" "), sum = 99;
    if (a.length === b.length) sum = a.reduce(function (t, w, i) { return t + slips(w, b[i]); }, 0);
    return sum <= 2 ? sum : a.join("") === b.join("") ? 0 : 99;
  }
  function score(text, c) { return Math.min.apply(0, names(c).map(function (n) { return match(text, n); })); }
  // ok: right. other: clearly the name of something else. vague: part of the right name. Otherwise it was not recognised.
  function judge(sys, card, typed) {
    var text = norm(typed), own, other = null, best = 99;
    if (!text) return { empty: true };
    // Cards that share a name (Kupffer cell, Kupffer cells) are not rivals.
    var mine = names(card).map(one);
    own = score(text, card);
    if (!own) return { ok: true };
    // Answers that are right but leave out the point of the question, such as keratinised.
    if ((card.vague || []).some(function (n) { return one(norm(n)) === one(text); })) return { vague: true };
    sys.cards.forEach(function (c) { if (!c.name || names(c).some(function (n) { return mine.indexOf(one(n)) > -1; })) return; var d = score(text, c); if (d < best) { best = d; other = c.name; } });
    if (own < best) return { ok: true };
    if (!best) return { other: other };
    if (text.length > 3 && names(card).some(function (n) { return (has(n, text) || has(n, one(text))) && !has(n, "non " + text); })) return { vague: true };
    return {};
  }

  /* ---------- image with highlights, zoom and pan ---------- */
  var uid = 0;
  function curve(q, closed) {
    var n = q.length, out = "M" + q[0], last = closed ? n : n - 1;
    function at(i) { return closed ? q[(i + n) % n] : q[Math.max(0, Math.min(n - 1, i))]; }
    for (var i = 0; i < last; i++) {
      var a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), t = 1 / 7;
      out += "C" + [b[0] + (c[0] - a[0]) * t, b[1] + (c[1] - a[1]) * t, c[0] - (d[0] - b[0]) * t, c[1] - (d[1] - b[1]) * t, c[0], c[1]].map(function (v) { return Math.round(v * 10) / 10; }).join(" ");
    }
    return out + (closed ? "Z" : "");
  }
  function shape(d, cls) {
    if (d.e) return s("ellipse", { cx: d.e[0], cy: d.e[1], rx: d.e[2], ry: d.e[3], transform: "rotate(" + (d.e[4] || 0) + " " + d.e[0] + " " + d.e[1] + ")", "class": cls || "" });
    if (d.p) return s("path", { d: curve(d.p, true), "class": cls || "" });
    return s("path", { d: curve(d.l, false), "class": cls || "", "stroke-width": d.width, "stroke-linejoin": "round", "stroke-linecap": "round" });
  }
  // How far a point is from a shape, in image pixels. Zero means inside it.
  function away(d, p) {
    if (d.e) {
      var a = -(d.e[4] || 0) * Math.PI / 180, dx = p[0] - d.e[0], dy = p[1] - d.e[1], u = dx * Math.cos(a) - dy * Math.sin(a), w = dx * Math.sin(a) + dy * Math.cos(a);
      return Math.max(0, (Math.hypot(u / d.e[2], w / d.e[3]) - 1) * Math.min(d.e[2], d.e[3]));
    }
    var q = d.p || d.l, best = 1e9, inside = false;
    q.forEach(function (b, i) {
      if (!i && !d.p) return;
      var c = q[(i || q.length) - 1], vx = b[0] - c[0], vy = b[1] - c[1], t = Math.max(0, Math.min(1, ((p[0] - c[0]) * vx + (p[1] - c[1]) * vy) / (vx * vx + vy * vy || 1)));
      best = Math.min(best, Math.hypot(p[0] - c[0] - t * vx, p[1] - c[1] - t * vy));
      if (b[1] > p[1] !== c[1] > p[1] && p[0] < (c[0] - b[0]) * (p[1] - b[1]) / (c[1] - b[1]) + b[0]) inside = !inside;
    });
    return d.p ? (inside ? 0 : best) : Math.max(0, best - d.width / 2);
  }
  function hits(shapes, p, slack) { return (shapes || []).some(function (d) { return away(d, p) <= slack; }); }
  function viewer(sys, key, alt, tall) {
    var im = sys.images[key], svg = s("svg", { viewBox: "0 0 " + im.w + " " + im.h, "aria-hidden": "true" });
    var stage = h("div", { "class": "stage" }, h("img", { src: src(sys.id, key), alt: alt, draggable: "false", fetchpriority: "high" }), svg);
    var view = h("div", { "class": "view", style: "aspect-ratio:" + im.w + "/" + im.h + ";width:min(100%,calc(" + (tall || 72) + "vh*" + im.w / im.h + "))" }, stage);
    var z = 1, x = 0, y = 0, pts = {}, gap = null, focus = null, picked = null, down = null;
    var out = h("button", { type: "button", "aria-label": "Zoom out", onclick: function () { mid(1 / 1.6); } }, "-");
    var inn = h("button", { type: "button", "aria-label": "Zoom in", onclick: function () { mid(1.6); } }, "+");
    function apply() {
      var w = view.clientWidth, t = view.clientHeight;
      x = Math.min(0, Math.max(w - w * z, x)); y = Math.min(0, Math.max(t - t * z, y));
      stage.style.setProperty("--z", z);
      stage.style.transform = "translate(" + x + "px," + y + "px) scale(" + z + ")";
      view.classList.toggle("zoomed", z > 1.01); out.disabled = z <= 1.01; inn.disabled = z > 4.9;
    }
    function zoomAt(f, cx, cy) { var n = Math.min(5, Math.max(1, z * f)); x = cx - (cx - x) * n / z; y = cy - (cy - y) * n / z; z = n; focus = null; apply(); }
    function mid(f) { zoomAt(f, view.clientWidth / 2, view.clientHeight / 2); }
    function pos(e) { var r = view.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    view.addEventListener("pointerdown", function (e) { pts[e.pointerId] = pos(e); gap = null; down = Object.keys(pts).length === 1 && !e.button ? pos(e) : null; });
    view.addEventListener("pointermove", function (e) {
      var was = pts[e.pointerId], p = pos(e), ids = Object.keys(pts);
      if (!was) return;
      pts[e.pointerId] = p;
      if (ids.length === 2) {
        var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (gap) zoomAt(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        gap = d;
      } else if (z > 1.01) { x += p[0] - was[0]; y += p[1] - was[1]; focus = null; apply(); }
    });
    function up(e) { delete pts[e.pointerId]; gap = null; }
    window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    // A click counts as a pick only if the pointer hardly moved, so dragging and pinching are left alone.
    view.addEventListener("pointerup", function (e) {
      var p = pos(e), from = down, k = im.w / view.clientWidth;
      down = null;
      if (picked && from && Math.hypot(p[0] - from[0], p[1] - from[1]) < 8) picked([Math.round((p[0] - x) / z * k), Math.round((p[1] - y) / z * k)]);
    });
    function pick(fn) { picked = fn; view.classList.toggle("pick", !!fn); }
    function dot(p, ok) { svg.append(s("circle", { cx: p[0], cy: p[1], r: im.w / 90, "class": "dot" + (ok ? " good" : p[2] ? " soft" : "") })); }
    view.addEventListener("dblclick", function (e) { if (picked) return; var p = pos(e); if (z > 1.01) zoomAt(0.01, 0, 0); else zoomAt(2.5, p[0], p[1]); });
    view.addEventListener("wheel", function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); var p = pos(e); zoomAt(Math.exp(-e.deltaY * .01), p[0], p[1]); }, { passive: false });
    function reframe() {
      if (focus) { var k = view.clientWidth / im.w; z = 2.6; x = view.clientWidth / 2 - focus[0] * k * z; y = view.clientHeight / 2 - focus[1] * k * z; }
      apply();
    }
    var ro = new ResizeObserver(reframe); ro.observe(view);

    // Boxes cover printed labels. Outlines mark the tissue itself.
    function show(cards, active, numbers) {
      svg.replaceChildren(); focus = null; z = 1; x = y = 0;
      cards.forEach(function (c, i) {
        (c.box || []).forEach(function (b) {
          var on = c === active, word = numbers ? String(i + 1) : "?";
          if (!numbers && !on) return;
          svg.append(s("rect", { x: b[0], y: b[1], width: b[2], height: b[3], "class": "box" + (on ? " on" : "") }),
            s("text", { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2, "font-size": Math.max(14, Math.min(b[3] * .8, im.w / 34)) }, word));
        });
      });
      if (active && active.at) outline(active.at);
      reframe();
    }
    // Hides printed text that would give the answer away, until the question is answered.
    function hide(boxes) { (boxes || []).forEach(function (b) { svg.append(s("rect", { x: b[0], y: b[1], width: b[2], height: b[3], "class": "box veil" })); }); }
    function reveal() { svg.querySelectorAll(".veil").forEach(function (r) { r.remove(); }); }
    function outline(at) {
      var id = "m" + (++uid), all = { x: 0, y: 0, width: im.w, height: im.h };
      var cut = s("mask", Object.assign({ id: id, maskUnits: "userSpaceOnUse" }, all), s("rect", Object.assign({ fill: "#fff" }, all)));
      at.forEach(function (d) { var k = shape(d); if (d.l) { k.setAttribute("fill", "none"); k.setAttribute("stroke", "#000"); } cut.append(k); });
      svg.append(cut, s("rect", Object.assign({ "class": "dim", mask: "url(#" + id + ")" }, all)));
      at.forEach(function (d) {
        if (d.l) { var e = shape(d); e.setAttribute("fill", "none"); e.setAttribute("stroke", "#00d9ae"); e.setAttribute("stroke-width", d.width + 7); svg.append(s("g", { mask: "url(#" + id + ")" }, e)); }
        else svg.append(shape(d, "halo"), shape(d, "ring"));
      });
      if (at.length === 1 && at[0].e && at[0].e[2] * 2 < im.w * .08) focus = at[0].e;
    }
    apply();
    var by = im.by ? h("small", { "class": "by" }, "Image: ", h("a", { href: im.page, target: "_blank", rel: "noopener" }, im.by), ", ",
      h("a", { href: im.terms, target: "_blank", rel: "noopener" }, im.licence), im.cropped ? ", " + (im.cropped === true ? "cropped" : im.cropped) : "") : null;
    return { el: h("div", {}, view, h("div", { "class": "tools" }, by, out, inn)), show: show, hide: hide, reveal: reveal, pick: pick, dot: dot, width: im.w,
      stop: function () { ro.disconnect(); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); } };
  }

  /* ---------- pages ---------- */
  function home() {
    var sum = { done: 0, right: 0, weak: 0 }, names = { done: 0, weak: 0 }, sure = false;
    var items = list.map(function (y) {
      var p = progress(y.id), n = progress(y.id, NAMES);
      names.done += n.done; names.weak += n.weak;
      sum.done += p.done; sum.right += p.right; sum.weak += p.weak;
      return h("li", {}, h("a", { href: "#/" + y.id }, h("img", { src: src(y.id, y.cover, true), alt: "", width: 320, height: 213 }),
        h("div", { "class": "label" }, h("span", {}, y.name), h("small", {}, (y.count ? " - " + y.count + " questions" : "") + " - " + tally(p)))));
    });
    main.append(h("div", { "class": "row top" }, h("a", { "class": "btn main", href: "#/weak" }, "Practise weak questions" + (sum.weak ? " (" + sum.weak + ")" : "")),
      h("a", { "class": "btn main", href: "#/weak-names" }, "Practise weak labels" + (names.weak ? " (" + names.weak + ")" : "")),
      h("a", { "class": "btn", href: "#/find" }, "Click on it"), h("a", { "class": "btn", href: "#/pairs" }, "Look-alikes"),
      sum.done ? h("span", { "class": "count" }, "All systems: " + tally(sum)) : null), h("ul", { "class": "systems" }, items));
    if (sum.done || names.done || Object.keys(read(FINDS)).length || Object.keys(read(ALIKE)).length || Object.keys(read(SESSION)).length) main.append(h("div", { "class": "reset" }, h("button", { "class": "btn", type: "button", onclick: function (e) {
      if (!sure) { sure = true; e.target.textContent = "Click again to delete all your stats"; return; }
      write(STATS, {}); write(NAMES, {}); write(FINDS, {}); write(ALIKE, {}); write(SESSION, {}); route();
    } }, "Reset my stats")));
  }

  // How many there are of each kind of quiz, and how they have gone: first for everything, then topic by topic.
  // Topics can be sorted. Choosing the same order again turns it round. The choice lasts until the page is closed.
  var SORTS = [["A to Z", function (t) { return t.name; }, 1], ["% right", function (t) { return t.done ? t.right / t.done : null; }, -1], ["Total questions", function (t) { return t.n; }, -1]], sorted = { by: 0, way: 1 };
  function stats() {
    var mine = ticket, KINDS = [[STATS, function (sys) { return sys.questions; }], [NAMES, named], [FINDS, finds], [ALIKE, pairs]];
    function add(a) { return a.reduce(function (t, r) { return { n: t.n + r.n, done: t.done + r.done, right: t.right + r.right }; }, { n: 0, done: 0, right: 0 }); }
    function tile(r, k, id) {
      return h(id ? "a" : "div", { "class": "tile", href: id && "#/" + id + "/" + MODES[k][0] }, h("span", {}, MODES[k][1]), h("b", {}, r.n),
        h("i", { "class": "bar", "aria-hidden": "true" }, h("i", { style: "width:" + 100 * r.right / (r.n || 1) + "%" }), h("i", { "class": "no", style: "width:" + 100 * (r.done - r.right) / (r.n || 1) + "%" })), h("small", {}, tally(r)));
    }
    main.append(h("p", {}, "Loading..."));
    loadAll(list.map(function (y) { return y.id; }), function (systems) {
      if (mine !== ticket) return;
      var rows = systems.map(function (sys) { return KINDS.map(function (K) { var p = progress(sys.id, K[0]); return { n: K[1](sys).length, done: p.done, right: p.right }; }); });
      var types = KINDS.map(function (K, k) { return add(rows.map(function (r) { return r[k]; })); }), all = add(types);
      var lost = list.filter(function (y) { return !systems.some(function (sys) { return sys.id === y.id; }); }).map(function (y) { return y.name; });
      var topics = systems.map(function (sys, n) {
        var sum = add(rows[n]);
        return { name: sys.title, n: sum.n, done: sum.done, right: sum.right, el: h("details", { "class": "topic" }, h("summary", {}, h("strong", {}, sys.title), h("span", {}, sum.n + " in total"), h("small", {}, tally(sum))),
          h("div", { "class": "tiles" }, rows[n].map(function (r, k) { return tile(r, k, sys.id); }))) };
      });
      var box = h("div"), btns = SORTS.map(function (S, k) { return h("button", { type: "button", onclick: function () { sorted = { by: k, way: sorted.by === k ? -sorted.way : S[2] }; sort(); } }); });
      function sort() {
        var key = SORTS[sorted.by][1];
        // Topics that are not started have no % right, so they always come last.
        topics.sort(function (a, b) { var x = key(a), y = key(b); return (x === null) - (y === null) || (x < y ? -1 : x > y ? 1 : 0) * sorted.way || (a.name < b.name ? -1 : 1); });
        box.append.apply(box, topics.map(function (t) { return t.el; }));
        btns.forEach(function (b, k) {
          var on = k === sorted.by, up = sorted.way > 0;
          b.textContent = !k ? on && !up ? "Z to A" : "A to Z" : SORTS[k][0] + (on ? up ? " \u2191" : " \u2193" : "");
          b.setAttribute("aria-pressed", String(on)); b.title = k && on ? (up ? "Lowest" : "Highest") + " first" : "";
        });
      }
      main.replaceChildren(h("h1", {}, "Stats"), lost.length ? h("div", { "class": "say bad lost" }, h("strong", {}, "Not counted, because it did not load: " + lost.join(", ")), h("p", {}, "Refresh the page to try again.")) : "",
        h("div", { "class": "part" }, h("h2", {}, "By question type"), h("p", { "class": "count" }, all.n.toLocaleString("en-GB") + " in total - " + tally(all))),
        h("div", { "class": "tiles" }, types.map(function (r, k) { return tile(r, k); })), h("div", { "class": "part" }, h("h2", {}, "By topic"), h("div", { "class": "sort", role: "group", "aria-label": "Sort topics by" }, h("span", { "class": "count" }, "Sort by"), btns)), box,
        h("p", { "class": "count note" }, "% right goes by your latest answer. In Name it and Click on it, only a right first try counts."));
      sort();
    });
  }

  // Weak items: the ones answered wrongly last time. Every system is ticked to begin with.
  // Questions and Name it labels each have their own list and their own saved session.
  var WEAK = {
    "weak": { store: STATS, ask: askQuestion, row: questionRow, title: "Weak questions", one: "question", tab: "Questions", items: function (sys) { return sys.questions; },
      about: "These are the questions you got wrong last time. Get one right and it leaves the list.", none: "Questions you get wrong will appear." },
    "weak-names": { store: NAMES, ask: askName, row: nameRow, title: "Weak labels", one: "label", tab: "Name it", items: named,
      about: "These are the labels you missed in Name it, or did not get at the first try. Name one first time and it leaves the list.", none: "Labels you miss in Name it will appear." },
    "weak-find": { store: FINDS, ask: askFind, row: findRow, title: "Weak structures", one: "structure", tab: "Click on it", items: finds,
      about: "These are the structures you missed in Click on it, or did not find at the first try. Find one first time and it leaves the list.", none: "Structures you miss in Click on it will appear." },
    "weak-pairs": { store: ALIKE, ask: askPair, row: pairRow, title: "Weak look-alikes", one: "pair", tab: "Look-alikes", items: pairs,
      about: "These are the look-alikes you mixed up last time. Get a pair right and it leaves the list.", none: "Pairs you mix up will appear." }
  };
  // Quizzes that mix every system.
  var MIXED = {
    "find": { store: FINDS, ask: askFind, row: findRow, title: "Click on it", items: finds },
    "pairs": { store: ALIKE, ask: askPair, row: pairRow, title: "Look-alikes", items: pairs }
  };
  function mixed(kind) {
    var K = MIXED[kind], mine = ticket, pool = [];
    main.append(h("p", {}, "Loading..."));
    loadAll(list.map(function (y) { return y.id; }), function (systems) {
      if (mine !== ticket) return;
      main.replaceChildren(h("h1", {}, K.title));
      systems.forEach(function (sys) { pool = pool.concat(wrap(sys, K.items(sys))); });
      if (pool.length) run(kind, pool, K.ask, K.row, K.store);
    });
  }
  function weak(kind) {
    var K = WEAK[kind], mine = ticket, left = read(SESSION)[kind], note = h("p", { "aria-live": "polite" }), all = h("input", { type: "checkbox", id: "all" });
    var rows = list.map(function (y) {
      var n = progress(y.id, K.store).weak, tick = h("input", { type: "checkbox" });
      tick.checked = true; tick.addEventListener("change", update);
      return { id: y.id, n: n, tick: tick, el: h("li", {}, h("label", {}, tick, h("span", {}, y.name), h("small", {}, n ? n + " to practise" : "none"))) };
    });
    var go = h("button", { "class": "btn main", type: "button", onclick: begin });
    function chosen() { return rows.filter(function (r) { return r.tick.checked; }); }
    function update() {
      var on = chosen(), n = on.reduce(function (t, r) { return t + r.n; }, 0);
      all.checked = on.length === rows.length; all.indeterminate = on.length > 0 && on.length < rows.length;
      go.disabled = !n; go.textContent = n ? "Practise " + n + " " + K.one + (n === 1 ? "" : "s") : "Practise";
      note.textContent = n ? "" : !on.length ? "Tick at least one system." : "Nothing to practise here. " + K.none;
    }
    all.addEventListener("change", function () { rows.forEach(function (r) { r.tick.checked = all.checked; }); update(); });
    function begin() {
      go.disabled = true; go.textContent = "Loading...";
      loadAll(chosen().filter(function (r) { return r.n; }).map(function (r) { return r.id; }), function (systems) {
        if (mine !== ticket) return;
        var stats = read(K.store), order = [];
        systems.forEach(function (sys) {
          wrap(sys, K.items(sys)).forEach(function (x) { var r = (stats[sys.id] || {})[x.id.split("/")[1]]; if (r && !r[2]) order.push(x.id); });
        });
        if (!order.length) return route();
        var s = read(SESSION); s[kind] = { order: shuffle(order), at: 0, missed: [] }; write(SESSION, s);
        location.hash = "#/" + kind + "/go";
      });
    }
    update();
    main.append(h("div", { "class": "plain" }, h("h1", {}, "Practise " + K.title.toLowerCase()), h("p", {}, K.about),
      left && left.at < left.order.length ? h("div", {}, h("a", { "class": "btn", href: "#/" + kind + "/go" }, "Carry on from " + K.one + " " + (left.at + 1) + " of " + left.order.length)) : null,
      h("ul", { "class": "ticks" }, h("li", {}, h("label", {}, all, h("strong", {}, "Everything"))), rows.map(function (r) { return r.el; })), note, h("div", { "class": "row" }, go)));
  }
  function weakRun(kind) {
    var K = WEAK[kind], mine = ticket, s = read(SESSION)[kind], ids = [];
    if (!s || !s.order || !s.order.length) return location.replace("#/" + kind);
    s.order.forEach(function (k) { var id = k.split("/")[0]; if (ids.indexOf(id) < 0) ids.push(id); });
    main.append(h("p", {}, "Loading..."));
    loadAll(ids, function (systems) { partners(systems, function () {
      if (mine !== ticket) return;
      main.replaceChildren(h("h1", {}, K.title));
      var pool = [];
      systems.forEach(function (sys) { pool = pool.concat(wrap(sys, K.items(sys))); });
      pool = pool.filter(function (x) { return s.order.indexOf(x.id) > -1; });
      if (!pool.length) return location.replace("#/" + kind);
      run(kind, pool, K.ask, K.row, K.store);
    }); });
  }

  function slides(sys, key) {
    var keys = Object.keys(sys.images);
    if (!sys.images[key]) {
      main.append(h("ul", { "class": "grid" }, keys.map(function (k) {
        return h("li", {}, h("a", { href: "#/" + sys.id + "/slides/" + k }, h("img", { src: src(sys.id, k, true), alt: "", loading: "lazy", width: 320, height: 240 }), h("span", {}, sys.images[k].title)));
      })));
      return;
    }
    var im = sys.images[key], cards = sys.cards.filter(function (c) { return c.img === key; }), v = viewer(sys, key, im.title), i = keys.indexOf(key);
    var marked = cards.filter(function (c) { return c.box || c.at; }), chosen = null;
    stop = v.stop;
    var btns = marked.map(function (c, n) {
      return h("button", { type: "button", "aria-pressed": "false", onclick: function () {
        chosen = chosen === c ? null : c; v.show(marked, chosen, true);
        btns.forEach(function (b, m) { b.setAttribute("aria-pressed", String(marked[m] === chosen)); });
      } }, (c.box ? (n + 1) + ". " : "") + c.name, c.note && h("small", {}, c.note));
    });
    v.show(marked, null, true);
    function go(n, word) { return keys[n] ? h("a", { "class": "btn", href: "#/" + sys.id + "/slides/" + keys[n] }, word) : null; }
    main.append(h("div", { "class": "desk" }, v.el, h("div", { "class": "side" }, h("h2", {}, im.title),
      cards.filter(function (c) { return !c.box && !c.at && c.note; }).map(function (c) { return h("p", {}, c.note); }),
      btns.length ? h("ul", { "class": "names" }, btns.map(function (b) { return h("li", {}, b); })) : null,
      im.page ? h("a", { href: im.page, target: "_blank", rel: "noopener" }, "Original image") : null,
      h("div", { "class": "row" }, go(i - 1, "Previous"), go(i + 1, "Next"), h("a", { "class": "btn", href: "#/" + sys.id + "/slides" }, "All slides")))));
    preload(sys, { img: keys[i + 1] });
  }

  // Runs a set of items one at a time, then shows the ones that were missed.
  // Each answer is saved, so a refresh carries on from the next question and earlier ones can be looked at again.
  // log holds one entry per item: { ok: right or not, a: what was answered, was: the result it replaced }
  function run(kind, pool, ask, row, store) {
    var items, log, i, v = null, box = h("div");
    main.append(box);
    stop = function () { if (v) v.stop(); document.onkeydown = null; };
    function ids(a) { return a.map(function (x) { return x.id; }); }
    function missed() { return items.filter(function (x, k) { return log[k] && !log[k].ok; }); }
    function open() { for (var k = 0; k < items.length; k++) if (!log[k]) return k; return items.length; }
    function save() { var s = read(SESSION); s[kind] = { order: ids(items), at: open(), missed: ids(missed()), log: log }; write(SESSION, s); }
    function resume() {
      var old = read(SESSION)[kind], by = {};
      pool.forEach(function (x) { by[x.id] = x; });
      if (!old || !old.order || !old.order.length || !old.order.every(function (k) { return by[k]; })) return false;
      items = old.order.map(function (k) { return by[k]; });
      // Quizzes saved before answers were kept only say which ones were missed.
      log = old.log || old.order.slice(0, old.at || 0).map(function (k) { return { ok: (old.missed || []).indexOf(k) < 0 }; });
      i = open();
      return true;
    }
    function go(k) { i = k; show(); window.scrollTo(0, 0); }
    function show() {
      if (v) { v.stop(); v = null; }
      document.onkeydown = null;
      if (i >= items.length) { if (open() === items.length) return end(); i = open(); }
      var x = items[i], n = i, past = log[n], done = log.filter(Boolean).length;
      credit(x.sys);
      if (x.it.img) v = viewer(x.sys, x.it.img, "Slide for this question");
      var side = h("div", { "class": "side" }, h("p", { "class": "count" }, (WEAK[kind] || MIXED[kind] ? x.sys.title + ": " : "") + (n + 1) + " of " + items.length + ", " + (done - missed().length) + " right",
        done ? h("button", { "class": "link", type: "button", onclick: function () { again(pool); } }, "Start again") : null));
      box.replaceChildren(v ? h("div", { "class": "desk" }, v.el, side) : h("div", { "class": x.it.a ? "" : "plain" }, side));
      var own = ask(x, side, v, function (ok, a) { log[n] = { ok: ok, a: a, was: record(store, x, ok) }; save(); }, {
        next: function () { go(n + 1); },
        last: n + 1 === items.length && items.every(function (y, k) { return k === n || log[k]; }),
        back: n ? h("button", { "class": "btn", type: "button", onclick: function () { go(n - 1); } }, "Previous") : null,
        // Older saved quizzes do not know which result to put back.
        undo: past && past.was === undefined ? null : h("button", { "class": "btn", type: "button", onclick: function () { restore(store, x, log[n].was); log[n] = null; save(); show(); } }, "Undo answer"),
        right: past && past.was === undefined ? null : h("button", { "class": "btn", type: "button", onclick: function () {
          var l = log[n]; restore(store, x, l.was);
          log[n] = { ok: true, a: Object.assign({}, l.a, { ok: true }), was: record(store, x, true) }; save(); show();
        } }, "I was right")
      }, past);
      if (own) v = own;
      if (items[n + 1]) preload(items[n + 1].sys, items[n + 1].it);
    }
    function again(set) { items = shuffle(set); log = []; save(); go(0); }
    function end() {
      var s = read(SESSION), miss = missed(); delete s[kind]; write(SESSION, s);
      box.replaceChildren(h("div", { "class": "plain" }, h("h1", {}, (items.length - miss.length) + " of " + items.length + " right"),
        h("div", { "class": "row" }, miss.length ? h("button", { "class": "btn main", type: "button", onclick: function () { again(miss); } }, "Retry the ones I missed") : null,
          h("button", { "class": "btn", type: "button", onclick: function () { save(); go(items.length - 1); } }, "Previous"),
          h("button", { "class": "btn", type: "button", onclick: function () { again(pool); } }, "Start again"), h("a", { "class": "btn", href: "#/" }, "All systems")),
        miss.length ? h("ul", { "class": "review" }, miss.map(function (m) { return h("li", {}, row(m)); })) : null));
    }
    if (resume()) show(); else again(pool);
  }
  // N and P move between questions. Letters typed into a box are left alone.
  function moveKeys(e, to, done) {
    var k = e.key.toLowerCase();
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === "n" && done) { e.preventDefault(); to.next(); }
    if (k === "p" && to.back) { e.preventDefault(); to.back.click(); }
  }

  function nameIt(sys) { run(sys.id + "/name", wrap(sys, named(sys)), askName, nameRow, NAMES); }
  function nameRow(x) { return [h("a", { href: "#/" + x.sys.id + "/slides/" + x.it.img }, x.it.name), x.it.note ? h("p", {}, x.it.note) : null]; }
  function askName(x, side, v, mark, to, past) {
      var sys = x.sys, c = x.it, tries = 0, spare = 1, first = "", over = false, say = h("div", { "aria-live": "polite" });
      v.show([c], c, false);
      var input = h("input", { id: "ans", type: "text", autocomplete: "off", autocapitalize: "none", spellcheck: "false" });
      var check = h("button", { "class": "btn main", type: "submit" }, "Check");
      var give = h("button", { "class": "btn", type: "button", onclick: function () { finish(false); } }, "Show answer");
      // first is the answer that was turned down first, kept so that the result can be corrected.
      function finish(ok) { var good = ok && !tries, a = { text: input.value, ok: ok, first: good ? "" : first }; mark(good, a); settle(ok, a.first); }
      function settle(ok, first) {
        over = true; input.disabled = true; check.textContent = to.last ? "See results" : "Next";
        if (to.undo) give.replaceWith(to.undo); else give.remove();
        say.replaceChildren(h("div", { "class": "say " + (ok ? "good" : "bad") }, h("strong", {}, ok ? "Yes: " + c.name : c.name), c.note && h("p", {}, c.note)),
          first && to.right ? h("div", { "class": "fix" }, h("span", {}, "You wrote \u201c" + first + "\u201d."), to.right) : "");
        check.focus({ preventScroll: true });
        document.onkeydown = function (e) { moveKeys(e, to, true); };
      }
      side.append(h("form", { onsubmit: function (e) {
        e.preventDefault();
        if (over) return to.next();
        // A question mark means "I don't know", the same as Show answer.
        if (/^[\s?]*\?[\s?]*$/.test(input.value)) return finish(false);
        var r = judge(sys, c, input.value);
        if (r.empty) return input.focus();
        if (r.ok) return finish(true);
        first = first || input.value.trim();
        // The first answer it does not recognise is free, because it may be a typo or a name the site does not know.
        var free = r.vague || !r.other && spare-- > 0;
        if (!free && ++tries > 1) return finish(false);
        say.replaceChildren(h("div", { "class": "say" + (free ? "" : " bad") }, h("strong", {}, r.vague ? "Close. Be more specific." : free ? "I don\u2019t recognise that. Check the spelling or try another name. This doesn\u2019t count as a try." : r.other ? "Not " + lower(r.other) + ". Try once more." : "Not quite. Try once more.")));
        input.select();
      } }, h("label", { "for": "ans" }, c.ask || "What is highlighted?"), input, h("div", { "class": "row" }, to.back, check, give)), say);
      if (past) { input.value = past.a ? past.a.text : ""; settle(past.a ? past.a.ok : past.ok, !past.ok && past.a ? past.a.first : ""); return; }
      if (matchMedia("(pointer:fine)").matches) input.focus({ preventScroll: true });
  }

  /* ---------- click on it ---------- */
  // spots are all the places that count as right. maybe marks places that are not clear enough to count either way.
  function findIt(sys) { run(sys.id + "/find", wrap(sys, finds(sys)), askFind, findRow, FINDS); }
  function findRow(x) { return [h("a", { href: "#/" + x.sys.id + "/slides/" + x.it.img }, x.it.name), h("p", {}, x.it.note)]; }
  // Names the smallest marked thing at a point, so that a wrong click still teaches something.
  function thing(sys, f, p) {
    var best = null, size = 1e9;
    finds(sys).concat(sys.cards).forEach(function (c) {
      var a = c.spots || c.at;
      if (c.img !== f.img || !a || !c.name || one(norm(c.name)) === one(norm(f.name))) return;
      a.forEach(function (d) {
        if (away(d, p) > 0) return;
        var q = d.p || d.l, n = d.e ? 4 * d.e[2] * d.e[3] : [0, 1].reduce(function (t, i) { var m = q.map(function (o) { return o[i]; }); return t * (Math.max.apply(0, m) - Math.min.apply(0, m) + (d.width || 0)); }, 1);
        if (n < size) { size = n; best = c.name; }
      });
    });
    return best;
  }
  function askFind(x, side, v, mark, to, past) {
    var sys = x.sys, f = x.it, tries = 0, soft = 0, seen = [], say = h("div", { "aria-live": "polite" }), slack = v.width * .012;
    var give = h("button", { "class": "btn", type: "button", onclick: function () { finish(false); } }, "Show answer"), row = h("div", { "class": "row" }, to.back, give);
    function finish(ok) { mark(ok && !tries, { ok: ok, seen: seen, soft: soft }); settle(ok); }
    function settle(ok) {
      var go = h("button", { "class": "btn main", type: "button", onclick: to.next }, to.last ? "See results" : "Next");
      v.pick(null); v.show([], { at: f.spots }, false);
      seen.forEach(function (p, n) { v.dot(p, ok && n === seen.length - 1); });
      say.replaceChildren(h("div", { "class": "say " + (ok ? "good" : "bad") }, h("strong", {}, ok ? "Yes: " + f.name : "Outlined on the slide: " + lower(f.name)), h("p", {}, f.note)),
        !ok && soft && to.right ? h("div", { "class": "fix" }, h("span", {}, "You picked " + (soft === 1 ? "a spot" : soft + " spots") + " I haven\u2019t marked. If one was right:"), to.right) : "");
      give.replaceWith(go); if (to.undo) row.append(to.undo);
      go.focus({ preventScroll: true });
      if (go.getBoundingClientRect().bottom > innerHeight) go.scrollIntoView({ block: "end" });
      document.onkeydown = function (e) { moveKeys(e, to, true); };
    }
    function hint(bad, text) { say.replaceChildren(h("div", { "class": "say" + (bad ? " bad" : "") }, h("strong", {}, text))); }
    side.append(h("p", { "class": "lead" }, f.ask), h("p", { "class": "count" }, "Click or tap the slide. Use + to zoom in."), say, row);
    if (past) { seen = past.a.seen; soft = past.a.soft || 0; settle(past.a.ok); return; }
    v.hide(f.cover);
    v.pick(function (p) {
      // In a mixed picture only some cells are marked. A cell marked as another type is wrong, and an unmarked one does not count.
      // The third pick that does not count shows the answer, so a question can never go on for ever.
      var rival = f.mixed && finds(sys).some(function (o) { return o !== f && o.img === f.img && (f.within || []).indexOf(o.name) < 0 && hits(o.spots, p, 0); });
      if (!rival && hits(f.spots, p, slack)) { seen.push(p); return finish(true); }
      if (!rival && (f.mixed || hits(f.maybe, p, slack))) {
        p.push(1); seen.push(p); v.dot(p);
        if (++soft > 2) return finish(false);
        return hint(false, (hits(f.maybe, p, slack) ? "That spot is not clear enough to count." : "I haven\u2019t marked that spot, so I can\u2019t tell.") + " Try another one. " + (soft === 1 ? "Two more like this" : "One more like this") + " and I\u2019ll show the answer.");
      }
      seen.push(p); v.dot(p);
      if (tries++) return finish(false);
      var other = thing(sys, f, p);
      hint(true, (other ? "You clicked: " + lower(other) + "." : "Not there.") + " Try once more.");
    });
    document.onkeydown = function (e) { moveKeys(e, to, false); };
  }

  /* ---------- look-alikes ---------- */
  // Some pairs use a picture from another system, so that system has to be loaded as well.
  function partners(systems, then) {
    var need = [];
    systems.forEach(function (sys) { pairs(sys).forEach(function (q) { [q.a, q.b].forEach(function (d) { if (d.sys && !loaded[d.sys] && need.indexOf(d.sys) < 0) need.push(d.sys); }); }); });
    loadAll(need, then);
  }
  function pairIt(sys) {
    var mine = ticket;
    partners([sys], function () { if (mine === ticket) run(sys.id + "/pairs", wrap(sys, pairs(sys)), askPair, pairRow, ALIKE); });
  }
  function pairRow(x) { return [h("strong", {}, x.it.a.name + " or " + lower(x.it.b.name)), h("p", {}, x.it.key)]; }
  function askPair(x, side, unused, mark, to, past) {
    // Which one is asked for, and which side it is on, change each time.
    var q = x.it, flip = past ? past.a.flip : Math.random() < .5, want = past ? past.a.want : Math.random() < .5 ? 0 : 1, done = false;
    var both = flip ? [q.b, q.a] : [q.a, q.b], after = h("div", { "class": "side", "aria-live": "polite" }), row = h("div", { "class": "row" }, to.back);
    var views = both.map(function (d, n) {
      var sys = loaded[d.sys || x.sys.id], v = viewer(sys, d.img, "Picture " + "AB"[n], 46), on = d.at ? d : d.mark && sys.cards.filter(function (c) { return c.img === d.img && c.name === d.mark; })[0];
      if (on) v.show([on], on, false);
      v.hide(d.cover);
      return v;
    });
    var notes = both.map(function () { return h("div"); });
    var btns = both.map(function (d, n) { return h("button", { type: "button", onclick: function () { pick(n); } }, h("b", {}, "AB"[n]), h("span", {}, "This one")); });
    function pick(n) { if (done) return; mark(n === want, { n: n, flip: flip, want: want }); settle(n); }
    function settle(n) {
      var ok = n === want, go = h("button", { "class": "btn main", type: "button", onclick: to.next }, to.last ? "See results" : "Next");
      done = true;
      both.forEach(function (d, k) {
        views[k].reveal(); btns[k].disabled = true; btns[k].lastChild.textContent = d.name;
        if (k === want) btns[k].classList.add("right"); else if (k === n) btns[k].classList.add("wrong");
        notes[k].replaceChildren(h("p", {}, d.tell));
      });
      after.append(h("div", { "class": "say " + (ok ? "good" : "bad") }, h("strong", {}, ok ? "Correct" : "It was " + "AB"[want]), h("p", {}, q.key)));
      row.append(go); if (to.undo) row.append(to.undo);
      go.focus({ preventScroll: true });
      if (go.getBoundingClientRect().bottom > innerHeight) go.scrollIntoView({ block: "end" });
    }
    side.append(h("p", { "class": "lead" }, "Which one shows " + (both[want].ask || lower(both[want].name)) + "?"),
      h("div", { "class": "pair" }, both.map(function (d, n) { return h("div", { "class": "half" }, views[n].el, h("div", { "class": "opts" }, btns[n]), notes[n]); })),
      h("p", { "class": "keys" }, "Keys: A or B to choose, Enter to confirm, N for next, P for previous"), after, row);
    document.onkeydown = function (e) {
      var n = "ab".indexOf(e.key.toLowerCase());
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Enter" && e.repeat) e.preventDefault();
      else if (n > -1 && e.key.length === 1) { if (!done) btns[n].focus(); } else moveKeys(e, to, done);
    };
    if (past) settle(past.a.n);
    return { stop: function () { views.forEach(function (v) { v.stop(); }); } };
  }

  function questions(sys) { run(sys.id + "/questions", wrap(sys, sys.questions), askQuestion, questionRow, STATS); }
  function questionRow(x) { return [h("strong", {}, x.it.lead), h("p", {}, x.it.options[x.it.answer] + ". " + x.it.why)]; }
  function askQuestion(x, side, v, mark, to, past) {
      var sys = x.sys, q = x.it;
      if (v) { var on = sys.cards.filter(function (c) { return c.img === q.img && c.name === q.mark; })[0]; if (on) v.show([on], on, false); v.hide(q.cover); }
      var done = false, chosen = -1, after = h("div", { "class": "side", "aria-live": "polite" }), bar = h("div", { "class": "row" }, to.back);
      var btns = q.options.map(function (o, n) { return h("button", { type: "button", onfocus: function () { choose(n); }, onclick: function () { pick(n); } }, h("b", {}, "ABCDE"[n]), h("span", {}, o)); });
      function pick(n) {
        if (done || !btns[n]) return;
        mark(n === q.answer, n); settle(n, n === q.answer);
      }
      function settle(n, ok) {
        done = true;
        if (v) v.reveal();
        btns.forEach(function (b, k) { b.disabled = true; if (k === q.answer) b.classList.add("right"); else if (k === n) b.classList.add("wrong"); });
        var go = h("button", { "class": "btn main", type: "button", onclick: to.next }, to.last ? "See results" : "Next");
        after.append(h("div", { "class": "say " + (ok ? "good" : "bad") }, h("strong", {}, ok ? "Correct" : "The answer is " + "ABCDE"[q.answer]), h("p", {}, q.why)));
        bar.append(go); if (to.undo) bar.append(to.undo);
        go.focus({ preventScroll: true });
        if (go.getBoundingClientRect().bottom > innerHeight) go.scrollIntoView({ block: "end" });
      }
      // A to E choose an option, Enter confirms it, and N moves on once it is answered, and P goes back.
      function choose(n) { chosen = n; btns.forEach(function (b, k) { b.classList.toggle("chosen", k === n); }); }
      document.onkeydown = function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var k = e.key.toLowerCase(), n = k.length === 1 ? "abcde".indexOf(k) : -1;
        if (k === "enter") {
          // Holding Enter must not skip past the explanation. A focused button handles Enter itself.
          if (e.repeat) e.preventDefault();
          else if (!done && chosen > -1 && e.target === document.body) { e.preventDefault(); pick(chosen); }
        } else if (n > -1) { if (!done && btns[n]) btns[n].focus(); } else moveKeys(e, to, done);
      };
      side.append(h("p", {}, q.stem), h("p", { "class": "lead" }, q.lead), h("div", { "class": "opts" }, btns), h("p", { "class": "keys" }, "Keys: A to E to choose, Enter to confirm, N for next, P for previous"), after, bar);
      if (past) settle(past.a, past.ok);
  }

  /* ---------- loading and moving between pages ---------- */
  // A file that fails is tried once more, because one lost connection would leave a whole system out.
  function load(id, then, again) {
    if (loaded[id]) return then(loaded[id]);
    document.head.append(h("script", { src: "systems/" + id + "/module.js", onload: function () { if (loaded[id]) prune(loaded[id]); then(loaded[id]); }, onerror: function () { if (again) then(null); else setTimeout(function () { load(id, then, true); }, 600); } }));
  }
  // Loads several systems and passes on the ones that worked.
  function loadAll(ids, then) {
    var left = ids.length, got = [];
    if (!left) return then(got);
    ids.forEach(function (id, n) { load(id, function (sys) { got[n] = sys; if (!--left) then(got.filter(Boolean)); }); });
  }
  function credit(sys) { foot.replaceChildren((sys ? sys.credit + " " : "") + "For study only. Not for diagnosis."); }
  function route() {
    if (stop) { stop(); stop = null; }
    var p = location.hash.replace(/^#\/?/, "").split("/"), y = list.filter(function (l) { return l.id === p[0]; })[0], mode = p[1] || "questions", mine = ++ticket;
    main.replaceChildren(); nav.replaceChildren(); foot.replaceChildren(); window.scrollTo(0, 0);
    if (p[0] === "stats") here.setAttribute("aria-current", "page"); else here.removeAttribute("aria-current");
    if (p[0] === "stats") { document.title = "Stats"; credit(); return stats(); }
    if (WEAK[p[0]]) {
      document.title = WEAK[p[0]].title; credit();
      Object.keys(WEAK).forEach(function (k) { nav.append(h("a", { href: "#/" + k, "aria-current": k === p[0] ? "page" : null }, WEAK[k].tab)); });
      return p[1] === "go" ? weakRun(p[0]) : weak(p[0]);
    }
    if (MIXED[p[0]]) {
      document.title = MIXED[p[0]].title; credit();
      Object.keys(MIXED).forEach(function (k) { nav.append(h("a", { href: "#/" + k, "aria-current": k === p[0] ? "page" : null }, MIXED[k].title)); });
      return mixed(p[0]);
    }
    if (!y) { document.title = "Histology"; credit(); return home(); }
    document.title = y.name + " histology";
    MODES.forEach(function (m) { nav.append(h("a", { href: "#/" + y.id + "/" + m[0], "aria-current": m[0] === mode ? "page" : null }, m[1])); });
    main.append(h("p", {}, "Loading..."));
    load(y.id, function (sys) {
      if (mine !== ticket) return;
      main.replaceChildren();
      if (!sys) return main.append(h("p", {}, "This system did not load. Check that systems/" + y.id + "/module.js exists and that its id matches the folder."));
      if (!(mode === "slides" && p[2])) main.append(h("h1", {}, y.name));
      credit(sys);
      if (mode === "slides") slides(sys, p[2]); else if (mode === "name") nameIt(sys);
      else if (mode === "find" || mode === "pairs") { if ((mode === "find" ? finds : pairs)(sys).length) (mode === "find" ? findIt : pairIt)(sys); else main.append(h("p", {}, "None for this system yet.")); }
      else questions(sys);
    });
  }

  /* ---------- night mode ---------- */
  // index.html sets the starting mode before the page is drawn. The choice is kept for next time.
  (function () {
    var root = document.documentElement, btn = document.getElementById("night");
    function label() { btn.textContent = root.dataset.theme === "dark" ? "Day mode" : "Night mode"; }
    btn.addEventListener("click", function () {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", root.dataset.theme); } catch (e) { /* storage blocked */ }
      label();
    });
    label();
  })();

  // Mistakes in a module are listed in the browser console.
  function problems(y) {
    var out = [], entry = list.filter(function (l) { return l.id === y.id; })[0];
    if (entry && entry.count !== y.questions.length) out.push("registry.js says " + entry.count + " questions but there are " + y.questions.length);
    y.cards.forEach(function (c) { if (!y.images[c.img]) out.push("card uses unknown image " + c.img); });
    finds(y).forEach(function (f) { if (!y.images[f.img]) out.push("click on it uses unknown image " + f.img); });
    pairs(y).forEach(function (q) { [q.a, q.b].forEach(function (d) {
      if (d.sys) return;
      if (!y.images[d.img]) out.push("look-alike uses unknown image " + d.img);
      if (d.mark && !y.cards.some(function (c) { return c.img === d.img && c.name === d.mark; })) out.push("look-alike highlights unknown card " + d.mark);
    }); });
    y.questions.forEach(function (q, n) {
      if (q.img && !y.images[q.img]) out.push("question " + (n + 1) + " uses unknown image " + q.img);
      if (q.mark && !y.cards.some(function (c) { return c.img === q.img && c.name === q.mark; })) out.push("question " + (n + 1) + " highlights unknown card " + q.mark);
      if (!q.options[q.answer]) out.push("question " + (n + 1) + " has an answer out of range");
    });
    return out;
  }
  return {
    add: function (y) { loaded[y.id] = y; y.title = (list.filter(function (l) { return l.id === y.id; })[0] || {}).name || y.id; problems(y).forEach(function (m) { console.error("[" + y.id + "] " + m); }); },
    start: function (a) { list = a.map(function (r) { return { id: r[0], name: r[1], cover: r[2], count: r[3] }; }); window.addEventListener("hashchange", route); route(); },
    _judge: judge, _away: away, _loaded: loaded
  };
})();
