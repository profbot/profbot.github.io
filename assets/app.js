/* Site code. It knows nothing about any one system.
   Only the list of systems loads at first. A system's module.js loads when it is opened,
   and each image loads when it is needed. */
var HISTO = (function () {
  "use strict";
  var list = [], loaded = {}, stop = null, ticket = 0;
  var main = document.getElementById("main"), nav = document.getElementById("nav"), foot = document.getElementById("foot");
  var MODES = [["questions", "Questions"], ["name", "Name it"], ["slides", "Slides"]];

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
  function preload(sys, item) { if (item && item.img) new Image().src = src(sys.id, item.img); }
  function lower(t) { return /^([A-Z]{2}|Bowman|Kupffer|Councilman|H[eoü]r|Graves|Hashimoto|Leydig|Sertoli|Reed|Libman|Aschoff|Call|Type|CIN)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }

  /* ---------- checking a typed name ---------- */
  function norm(t) {
    return t.toLowerCase().replace(/α/g, "alpha").replace(/β/g, "beta").normalize("NFD").replace(/[\u0300-\u036f'’]/g, "").replace(/\(.*?\)/g, " ")
      .replace(/[^a-z0-9]+/g, " ").replace(/\b(the|an|of)\b/g, " ").replace(/^\s*a\s/, " ").replace(/\s+/g, " ").trim();
  }
  function distance(a, b) {
    var row = [], i, j, prev, tmp;
    for (j = 0; j <= b.length; j++) row[j] = j;
    for (i = 1; i <= a.length; i++) {
      prev = row[0]; row[0] = i;
      for (j = 1; j <= b.length; j++) { tmp = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = tmp; }
    }
    return row[b.length];
  }
  function has(t, w) { return (" " + t + " ").indexOf(" " + w + " ") > -1; }
  // Pairs that must never be excused as typos of each other.
  var PAIRS = [["thick", "thin"], ["proximal", "distal"], ["afferent", "efferent"], ["ascending", "descending"], ["anterior", "posterior"], ["intima", "media"], ["low", "high"]];
  function names(c) { return [c.name].concat(c.also || []).map(norm); }
  function one(n) { return n.replace(/s$/, ""); }
  function score(text, c) {
    var best = 99, digits = text.replace(/\D/g, "");
    names(c).forEach(function (n) {
      var d = distance(text, n), allow = n.length < 5 ? 0 : n.length < 9 ? 1 : 2;
      var clash = digits !== n.replace(/\D/g, "") || PAIRS.some(function (p) { return p.some(function (w, i) { return has(text, w) && has(n, p[1 - i]) && !has(n, w); }); });
      if (!clash && d <= allow && d < best) best = d;
    });
    return best;
  }
  function judge(sys, card, typed) {
    var text = norm(typed), own, other = null, best = 99;
    if (!text) return { empty: true };
    // Cards that share a name (Kupffer cell, Kupffer cells) are not rivals.
    var mine = names(card).map(one);
    own = score(text, card);
    sys.cards.forEach(function (c) { if (!c.name || names(c).some(function (n) { return mine.indexOf(one(n)) > -1; })) return; var d = score(text, c); if (d < best) { best = d; other = c.name; } });
    if (own < 99 && own <= best) return { ok: true };
    if (best > 0 && text.length > 3 && names(card).some(function (n) { return has(n, text) || has(n, text.replace(/s$/, "")); })) return { vague: true };
    return { other: other };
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
  function viewer(sys, key, alt) {
    var im = sys.images[key], svg = s("svg", { viewBox: "0 0 " + im.w + " " + im.h, "aria-hidden": "true" });
    var stage = h("div", { "class": "stage" }, h("img", { src: src(sys.id, key), alt: alt, draggable: "false", fetchpriority: "high" }), svg);
    var view = h("div", { "class": "view", style: "aspect-ratio:" + im.w + "/" + im.h + ";width:min(100%,calc(72vh*" + im.w / im.h + "))" }, stage);
    var z = 1, x = 0, y = 0, pts = {}, gap = null, focus = null;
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
    view.addEventListener("pointerdown", function (e) { pts[e.pointerId] = pos(e); gap = null; });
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
    view.addEventListener("dblclick", function (e) { var p = pos(e); if (z > 1.01) zoomAt(0.01, 0, 0); else zoomAt(2.5, p[0], p[1]); });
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
    return { el: h("div", {}, view, h("div", { "class": "tools" }, out, inn)), show: show,
      stop: function () { ro.disconnect(); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); } };
  }

  /* ---------- pages ---------- */
  function home() {
    main.append(h("ul", { "class": "systems" }, list.map(function (y) {
      return h("li", {}, h("a", { href: "#/" + y.id }, h("img", { src: src(y.id, y.cover, true), alt: "", width: 320, height: 213 }), h("span", {}, y.name), y.count ? h("small", {}, y.count + " questions") : null));
    })));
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
  function run(sys, items, ask, row) {
    var i = 0, missed = [], v = null, box = h("div");
    main.append(box);
    stop = function () { if (v) v.stop(); document.onkeydown = null; };
    items = shuffle(items);
    function next() {
      if (v) { v.stop(); v = null; }
      document.onkeydown = null;
      if (i >= items.length) return end();
      var it = items[i];
      if (it.img) v = viewer(sys, it.img, "Slide for this question");
      var side = h("div", { "class": "side" }, h("p", { "class": "count" }, (i + 1) + " of " + items.length + ", " + (i - missed.length) + " right"));
      box.replaceChildren(v ? h("div", { "class": "desk" }, v.el, side) : h("div", { "class": "plain" }, side));
      ask(it, side, v, function (ok) { if (!ok) missed.push(it); }, function () { i++; next(); window.scrollTo(0, 0); }, i + 1 === items.length);
      preload(sys, items[i + 1]);
    }
    function again(set) { items = shuffle(set); missed = []; i = 0; next(); window.scrollTo(0, 0); }
    function end() {
      box.replaceChildren(h("div", { "class": "plain" }, h("h1", {}, (items.length - missed.length) + " of " + items.length + " right"),
        h("div", { "class": "row" }, missed.length ? h("button", { "class": "btn main", type: "button", onclick: function () { again(missed); } }, "Retry the ones I missed") : null,
          h("button", { "class": "btn", type: "button", onclick: function () { again(items); } }, "Start again"), h("a", { "class": "btn", href: "#/" }, "All systems")),
        missed.length ? h("ul", { "class": "review" }, missed.map(function (m) { return h("li", {}, row(m)); })) : null));
    }
    next();
  }

  function nameIt(sys) {
    run(sys, sys.cards.filter(function (c) { return c.name; }), function (c, side, v, mark, next, last) {
      var tries = 0, over = false, say = h("div", { "aria-live": "polite" });
      v.show([c], c, false);
      var input = h("input", { id: "ans", type: "text", autocomplete: "off", autocapitalize: "none", spellcheck: "false" });
      var check = h("button", { "class": "btn main", type: "submit" }, "Check");
      var give = h("button", { "class": "btn", type: "button", onclick: function () { finish(false); } }, "Show answer");
      function finish(ok) {
        over = true; mark(ok && !tries); input.disabled = true; give.remove(); check.textContent = last ? "See results" : "Next";
        say.replaceChildren(h("div", { "class": "say " + (ok ? "good" : "bad") }, h("strong", {}, ok ? "Yes: " + c.name : c.name), c.note && h("p", {}, c.note)));
        check.focus({ preventScroll: true });
      }
      side.append(h("form", { onsubmit: function (e) {
        e.preventDefault();
        if (over) return next();
        var r = judge(sys, c, input.value);
        if (r.empty) return input.focus();
        if (r.ok) return finish(true);
        if (!r.vague && ++tries > 1) return finish(false);
        say.replaceChildren(h("div", { "class": "say" + (r.vague ? "" : " bad") }, h("strong", {}, r.vague ? "Close. Be more specific." : r.other ? "Not " + lower(r.other) + ". Try once more." : "Not quite. Try once more.")));
        input.select();
      } }, h("label", { "for": "ans" }, c.ask || "What is highlighted?"), input, h("div", { "class": "row" }, check, give)), say);
      if (matchMedia("(pointer:fine)").matches) input.focus({ preventScroll: true });
    }, function (c) { return [h("a", { href: "#/" + sys.id + "/slides/" + c.img }, c.name), c.note ? h("p", {}, c.note) : null]; });
  }

  function questions(sys) {
    run(sys, sys.questions, function (q, side, v, mark, next, last) {
      if (v) { var on = sys.cards.filter(function (c) { return c.img === q.img && c.name === q.mark; })[0]; if (on) v.show([on], on, false); }
      var done = false, after = h("div", { "class": "side", "aria-live": "polite" });
      var btns = q.options.map(function (o, n) { return h("button", { type: "button", onclick: function () { pick(n); } }, h("b", {}, "ABCDE"[n]), h("span", {}, o)); });
      function pick(n) {
        if (done || !btns[n]) return;
        done = true;
        var ok = n === q.answer; mark(ok);
        btns.forEach(function (b, k) { b.disabled = true; if (k === q.answer) b.classList.add("right"); else if (k === n) b.classList.add("wrong"); });
        var go = h("button", { "class": "btn main", type: "button", onclick: next }, last ? "See results" : "Next");
        after.append(h("div", { "class": "say " + (ok ? "good" : "bad") }, h("strong", {}, ok ? "Correct" : "The answer is " + "ABCDE"[q.answer]), h("p", {}, q.why)), h("div", {}, go));
        go.focus({ preventScroll: true });
        if (go.getBoundingClientRect().bottom > innerHeight) go.scrollIntoView({ block: "end" });
      }
      document.onkeydown = function (e) { var n = "abcde".indexOf(e.key.toLowerCase()); if (n > -1 && !e.ctrlKey && !e.metaKey && !e.altKey) pick(n); };
      side.append(h("p", {}, q.stem), h("p", { "class": "lead" }, q.lead), h("div", { "class": "opts" }, btns), after);
    }, function (q) { return [h("strong", {}, q.lead), h("p", {}, q.options[q.answer] + ". " + q.why)]; });
  }

  /* ---------- loading and moving between pages ---------- */
  function load(id, then) {
    if (loaded[id]) return then(loaded[id]);
    main.append(h("p", {}, "Loading..."));
    document.head.append(h("script", { src: "systems/" + id + "/module.js", onload: function () { then(loaded[id]); }, onerror: function () { then(null); } }));
  }
  function route() {
    if (stop) { stop(); stop = null; }
    var p = location.hash.replace(/^#\/?/, "").split("/"), y = list.filter(function (l) { return l.id === p[0]; })[0], mode = p[1] || "questions", mine = ++ticket;
    main.replaceChildren(); nav.replaceChildren(); foot.replaceChildren(); window.scrollTo(0, 0);
    if (!y) { document.title = "Histology"; foot.append("For study only. Not for diagnosis."); return home(); }
    document.title = y.name + " histology";
    MODES.forEach(function (m) { nav.append(h("a", { href: "#/" + y.id + "/" + m[0], "aria-current": m[0] === mode ? "page" : null }, m[1])); });
    load(y.id, function (sys) {
      if (mine !== ticket) return;
      main.replaceChildren();
      if (!sys) return main.append(h("p", {}, "This system did not load. Check that systems/" + y.id + "/module.js exists and that its id matches the folder."));
      if (!(mode === "slides" && p[2])) main.append(h("h1", {}, y.name));
      foot.append(sys.credit + " For study only. Not for diagnosis.");
      if (mode === "slides") slides(sys, p[2]); else if (mode === "name") nameIt(sys); else questions(sys);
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
    y.questions.forEach(function (q, n) {
      if (q.img && !y.images[q.img]) out.push("question " + (n + 1) + " uses unknown image " + q.img);
      if (q.mark && !y.cards.some(function (c) { return c.img === q.img && c.name === q.mark; })) out.push("question " + (n + 1) + " highlights unknown card " + q.mark);
      if (!q.options[q.answer]) out.push("question " + (n + 1) + " has an answer out of range");
    });
    return out;
  }
  return {
    add: function (y) { loaded[y.id] = y; problems(y).forEach(function (m) { console.error("[" + y.id + "] " + m); }); },
    start: function (a) { list = a.map(function (r) { return { id: r[0], name: r[1], cover: r[2], count: r[3] }; }); window.addEventListener("hashchange", route); route(); },
    _judge: judge, _loaded: loaded
  };
})();
