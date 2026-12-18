// x2ai-avatar — Psychoscript host half for OpenCode Rune Desktop 2.6+.
//
// The 10k-line DOM GUI stays untouched in gui-experimental.cjs. It runs inside
// an isolated embedded web surface created by Embeds.CreateAsync(); this host
// half feeds it session/event/focus state and proxies its bridge requests
// (127.0.0.1:47821) through Http.FetchAsync. The embed is pinned to the bottom
// corner in the window.overlay slot and resized to its own visible content so
// it does not cover the app outside the avatar / panel.

const plugin = require("@opencode/plugin");
const ui = require("@opencode/ui");
const BUNDLE = require("./embed-bundle");

const STORE_NAME = "x2ai-avatar-local-storage";
const BRIDGE_PREFIX = "http://127.0.0.1:47821";

// JSON inside a <script> must not contain literal "</script" or "<!--".
// Escaping every "<" as \u003c is valid JSON and prevents both.
function safeJson(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

const RUNTIME = String.raw`
  "use strict";
  // A hidden embed's native timers are throttled by WebKit (~1 Hz), which
  // freezes the talk plan and makes tab switches lag. Keep our own clock and
  // pump due callbacks from the host EvalAsync loop instead.
  (function () {
    var timerSeq = 1;
    var timerMap = new Map();
    function addTimer(fn, args, delay, interval) {
      var id = timerSeq++;
      var ms = Math.max(interval ? 1 : 0, Number(delay) || 0);
      timerMap.set(id, {
        id: id,
        fn: fn,
        args: args,
        due: Date.now() + ms,
        interval: interval ? ms : 0
      });
      return id;
    }
    function clearTimer(id) { timerMap.delete(Number(id)); }
    window.setTimeout = function (fn, delay) {
      return addTimer(fn, Array.prototype.slice.call(arguments, 2), delay, false);
    };
    window.setInterval = function (fn, delay) {
      return addTimer(fn, Array.prototype.slice.call(arguments, 2), delay, true);
    };
    window.clearTimeout = clearTimer;
    window.clearInterval = clearTimer;
    window.requestAnimationFrame = function (fn) {
      return addTimer(fn, [], 16, false);
    };
    window.cancelAnimationFrame = clearTimer;
    window.__x2aiPumpTimers = function () {
      var guard = 0;
      while (guard++ < 500) {
        var now = Date.now();
        var best = null;
        timerMap.forEach(function (t) {
          if (t.due <= now && (!best || t.due < best.due || (t.due === best.due && t.id < best.id))) best = t;
        });
        if (!best) break;
        if (best.interval > 0) {
          best.due = now + best.interval;
        } else {
          timerMap.delete(best.id);
        }
        try {
          if (typeof best.fn === "function") best.fn.apply(null, best.args);
        } catch (e) {
          try { console.error("x2ai timer error", e); } catch (e2) {}
        }
      }
    };
  })();
  window.__x2aiNativeMode = true;
  try {
    if (navigator.clipboard) {
      navigator.clipboard.writeText = function (text) {
        rawSend({ type: "clipboard", text: String(text === undefined ? "" : text) });
        return Promise.resolve();
      };
    }
  } catch (e) {}
  var hostStorage = {};
  var hostFocused = true;
  var hostVisible = true;
  var currentState = { current: null, open: [], sideOpen: false };
  var started = false;
  var effects = [];
  var cleanups = [];
  var cleanupSink = null;
  var handlerMap = {};
  var pendingEvents = [];
  var pendingFetch = new Map();
  var fetchParts = {};
  var reqSeq = 0;
  var root = null;
  var boxEl = null;
  var subBoxEl = null;
  var lastBoundsKey = "";
  var measureTimer = null;
  var lastVisualKey = "";
  var lastVisualAt = 0;
  var lastFramesKey = "";
  var lastPanelKey = "";
  var lastPanelAt = 0;

  function rawSend(payload) {
    try {
      if (!window.opencode || typeof window.opencode.postMessage !== "function") return false;
      window.opencode.postMessage(payload);
      return true;
    } catch (e) {
      return false;
    }
  }

  var storage = {
    getItem: function (key) {
      key = String(key);
      return Object.prototype.hasOwnProperty.call(hostStorage, key) ? String(hostStorage[key]) : null;
    },
    setItem: function (key, value) {
      key = String(key);
      value = String(value);
      hostStorage[key] = value;
      rawSend({ type: "storage", key: key, value: value });
    },
    removeItem: function (key) {
      key = String(key);
      if (!Object.prototype.hasOwnProperty.call(hostStorage, key)) return;
      delete hostStorage[key];
      rawSend({ type: "storage", key: key, value: null });
    },
    clear: function () {
      var keys = Object.keys(hostStorage);
      hostStorage = {};
      for (var i = 0; i < keys.length; i++) rawSend({ type: "storage", key: keys[i], value: null });
    },
    key: function (index) {
      var keys = Object.keys(hostStorage);
      return index >= 0 && index < keys.length ? keys[index] : null;
    }
  };
  Object.defineProperty(storage, "length", {
    get: function () { return Object.keys(hostStorage).length; }
  });
  try {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      enumerable: true,
      value: storage
    });
  } catch (e) {
    try { window.localStorage = storage; } catch (e2) {}
  }

  try { document.hasFocus = function () { return !!hostFocused; }; } catch (e) {}
  try {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: function () { return !hostVisible; }
    });
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: function () { return hostVisible ? "visible" : "hidden"; }
    });
  } catch (e) {}

  function replaceStorage(next) {
    var map = {};
    if (next && typeof next === "object") {
      for (var k in next) {
        if (Object.prototype.hasOwnProperty.call(next, k)) map[String(k)] = String(next[k]);
      }
    }
    hostStorage = map;
  }

  function makeResponse(data) {
    var text = data && data.text !== undefined && data.text !== null ? String(data.text) : "";
    return {
      ok: !!(data && data.ok),
      status: Number(data && data.status) || 0,
      json: function () {
        return new Promise(function (resolve, reject) {
          try {
            if (data && data.json !== undefined) return resolve(data.json);
            if (!text) throw new Error((data && data.error) || "empty response");
            resolve(JSON.parse(text));
          } catch (e) {
            reject(e);
          }
        });
      },
      text: function () { return Promise.resolve(text); }
    };
  }

  window.fetch = function (url, init) {
    return new Promise(function (resolve, reject) {
      if (!window.opencode || typeof window.opencode.postMessage !== "function") {
        reject(new Error("bridge unavailable"));
        return;
      }
      var id = ++reqSeq;
      var timeout = setTimeout(function () {
        var pending = pendingFetch.get(id);
        if (!pending) return;
        pendingFetch.delete(id);
        pending.reject(new Error("bridge timeout"));
      }, 20000);
      pendingFetch.set(id, {
        resolve: function (value) { clearTimeout(timeout); resolve(value); },
        reject: function (err) { clearTimeout(timeout); reject(err); }
      });
      var method = (init && init.method) || "GET";
      var headers = {};
      if (init && init.headers) {
        if (typeof init.headers.forEach === "function") {
          init.headers.forEach(function (v, k) { headers[String(k)] = String(v); });
        } else {
          for (var k in init.headers) {
            if (Object.prototype.hasOwnProperty.call(init.headers, k)) headers[String(k)] = String(init.headers[k]);
          }
        }
      }
      var body = init && init.body !== undefined && init.body !== null ? String(init.body) : undefined;
      rawSend({
        type: "fetch",
        id: id,
        url: String(url),
        method: String(method).toUpperCase(),
        headers: headers,
        body: body
      });
    });
  };

  var emitter = {
    on: function (name, handler) {
      name = String(name);
      if (!handlerMap[name]) handlerMap[name] = [];
      handlerMap[name].push(handler);
      return function () {
        var list = handlerMap[name];
        if (!list) return;
        var idx = list.indexOf(handler);
        if (idx >= 0) list.splice(idx, 1);
      };
    }
  };

  function dispatchEvent(name, event) {
    var list = handlerMap[name];
    if (!list || !list.length) return;
    var copy = list.slice();
    for (var i = 0; i < copy.length; i++) {
      try { copy[i](event); } catch (e) { console.error("x2ai event handler", name, e); }
    }
  }

  function onCleanup(fn) {
    if (typeof fn !== "function") return;
    if (cleanupSink) cleanupSink.push(fn);
    else cleanups.push(fn);
  }

  function createKeyed(source, fn) {
    var key = null;
    try { key = source(); } catch (e) { key = null; }
    if (!key) return;
    var prevSink = cleanupSink;
    var mine = [];
    cleanupSink = mine;
    try { fn(key); } catch (e) { console.error("x2ai keyed setup", e); }
    finally { cleanupSink = prevSink; }
    if (mine.length) {
      cleanups.push(function () {
        for (var i = 0; i < mine.length; i++) {
          try { mine[i](); } catch (e) {}
        }
      });
    }
  }

  function createEffect(fn) {
    if (typeof fn !== "function") return;
    var run = function () {
      try { fn(); } catch (e) { console.error("x2ai effect", e); }
    };
    effects.push(run);
    run();
  }

  function fakeRequire(name) {
    if (name === "@opencode/plugin/gui") {
      return {
        Plugin: { define: function (spec) { return spec; } },
        Slot: function Slot() {},
        createKeyed: createKeyed
      };
    }
    if (name === "solid-js") {
      return { createEffect: createEffect, onCleanup: onCleanup };
    }
    throw new Error("Cannot find module " + name);
  }

  var fakeCtx = {
    sessions: {
      current: function () { return currentState.current; },
      list: function () { return currentState.open || []; }
    },
    layout: {
      side: {
        opened: function (session) {
          if (!currentState.sideOpen) return false;
          if (!session || !session.id) return true;
          return !!(currentState.current && session.id === currentState.current.id);
        }
      }
    },
    servers: {
      get: function (name) {
        if (name !== "sidecar") return null;
        return { data: emitter };
      }
    },
    add: function (slot, spec) {
      if (spec && typeof spec.render === "function") {
        window.__x2aiAvatarSlotRender = spec.render;
      }
    }
  };

  function applyState(state) {
    if (!state) return;
    currentState = {
      current: state.current || null,
      open: Array.isArray(state.open) ? state.open : [],
      sideOpen: !!state.sideOpen
    };
  }

  function setFocused(next, forceEvent) {
    var value = !!next;
    var changed = value !== hostFocused;
    hostFocused = value;
    if (!started) return;
    if (changed || forceEvent) {
      try {
        window.dispatchEvent(new Event(value ? "focus" : "blur"));
      } catch (e) {}
    }
  }

  function setVisible(next, forceEvent) {
    var value = !!next;
    var changed = value !== hostVisible;
    hostVisible = value;
    if (!started) return;
    if (changed || forceEvent) {
      try { document.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
    }
  }

  function startBundle() {
    if (started) return;
    started = true;
    try {
      var moduleObj = { exports: {} };
      var fn = new Function("require", "module", "exports", BUNDLE);
      fn(fakeRequire, moduleObj, moduleObj.exports);
      var spec = moduleObj.exports;
      if (typeof spec === "function") spec = spec();
      if (spec && typeof spec.setup === "function") spec.setup(fakeCtx);
      var render = window.__x2aiAvatarSlotRender;
      if (typeof render !== "function") throw new Error("slot render was not registered");
      var node = render();
      if (!node) throw new Error("slot render returned nothing");
      root = node;
      root.style.position = "absolute";
      root.style.left = "0";
      root.style.right = "0";
      root.style.bottom = "0";
      root.style.top = "auto";
      root.style.width = "100%";
      root.style.height = "0";
      root.style.pointerEvents = "none";
      root.style.userSelect = "none";
      document.body.appendChild(root);
      boxEl = root.children && root.children[0] ? root.children[0] : null;
      subBoxEl = root.children && root.children[1] ? root.children[1] : null;
      // Host state may have changed while the bundle was booting.
      if (!hostFocused) {
        setTimeout(function () { try { window.dispatchEvent(new Event("blur")); } catch (e) {} }, 0);
      }
      if (!hostVisible) {
        setTimeout(function () { try { document.dispatchEvent(new Event("visibilitychange")); } catch (e) {} }, 0);
      }
      var queued = pendingEvents.slice();
      pendingEvents.length = 0;
      for (var i = 0; i < queued.length; i++) dispatchEvent(queued[i].name, queued[i].event);
      measureBounds();
      if (!measureTimer) measureTimer = setInterval(measureBounds, 100);
      publishVisual();
    } catch (e) {
      console.error("x2ai avatar boot failed", e);
      rawSend({ type: "bootError", error: String((e && e.stack) || e) });
    }
  }

  function publishPanel(force) {
    if (typeof window.__x2aiNativePanelSnapshot !== "function") return;
    var dirty = !!window.__x2aiNativePanelDirty;
    var now = Date.now();
    if (!force && !dirty && now - lastPanelAt < 90) return;
    var ps = null;
    try { ps = window.__x2aiNativePanelSnapshot(); } catch (e) { return; }
    lastPanelAt = now;
    window.__x2aiNativePanelDirty = false;
    var pk = "";
    try { pk = ps ? JSON.stringify(ps) : ""; } catch (e) { return; }
    if (!force && pk === lastPanelKey) return;
    lastPanelKey = pk;
    rawSend({ type: "panel", panel: ps });
  }

  function publishVisual(force) {
    if (typeof window.__x2aiNativeSnapshot !== "function") return;
    publishPanel(force);
    var snap = null;
    try { snap = window.__x2aiNativeSnapshot(); } catch (e) { return; }
    if (!snap) return;
    try {
      if (typeof window.__x2aiNativeFrames === "function") {
        var fr = window.__x2aiNativeFrames();
        if (fr && Array.isArray(fr.frames) && fr.key && fr.key !== lastFramesKey) {
          lastFramesKey = fr.key;
          rawSend({ type: "preload", key: fr.key, frames: fr.frames });
        }
      }
    } catch (e) {}
    var now = Date.now();
    if (!force && !snap.active && now - lastVisualAt < 50) return;
    lastVisualAt = now;
    var key;
    try { key = JSON.stringify(snap); } catch (e) { return; }
    if (!force && key === lastVisualKey) return;
    lastVisualKey = key;
    rawSend({ type: "visual", visual: snap });
  }
  window.__x2aiNativePublish = function () { publishVisual(false); };

  function measureBounds() {
    if (!root) return;
    var vw = window.innerWidth || document.documentElement.clientWidth || 1;
    // The embed starts at 1x1; give the page a virtual canvas at least 800px
    // wide, anchored to the avatar side, so box widths compute correctly even
    // before the host has sized the surface.
    var virtualW = Math.max(vw, 800);
    var wantRight = boxEl && boxEl.style && boxEl.style.left === "auto";
    try {
      root.style.left = wantRight ? "auto" : "0";
      root.style.right = wantRight ? "0" : "auto";
      root.style.width = virtualW + "px";
    } catch (e) {}
    var side = wantRight ? "right" : "left";
    // Wait until the main frame is actually decoded: offsetWidth would be 0
    // and the first bounds would collapse to the tiny probe buttons.
    var mainImg = null;
    try { mainImg = boxEl && boxEl.querySelector ? boxEl.querySelector("img") : null; } catch (e) {}
    if (!mainImg || !mainImg.complete || !mainImg.naturalWidth || !mainImg.offsetHeight) return;

    var minLeft = Infinity;
    var minTop = Infinity;
    var maxRight = -Infinity;
    var count = 0;

    // Measure layout offsets instead of getBoundingClientRect: the GUI bounces
    // and tilts the box with CSS transforms (talk, breathing, sleep, rage),
    // which made rect bounds jitter by a pixel every second and repeatedly
    // resized the native embed surface. Offsets ignore transforms, so bounds
    // stay stable through every animation.
    function layoutRect(el) {
      var x = 0;
      var y = 0;
      var cur = el;
      var guard = 0;
      while (cur && cur !== root && guard++ < 48) {
        x += cur.offsetLeft || 0;
        y += cur.offsetTop || 0;
        var parent = cur.offsetParent;
        if (!parent || parent === cur) break;
        cur = parent;
      }
      return { left: x, top: y, right: x + (el.offsetWidth || 0), bottom: y + (el.offsetHeight || 0) };
    }

    function visit(el) {
      if (!el || el.nodeType !== 1) return;
      if (el === subBoxEl) {
        var tr = String(el.style.transform || "");
        if (el.style.display === "none" || tr.indexOf("100%") >= 0) return;
      }
      var cs = null;
      try { cs = window.getComputedStyle(el); } catch (e) {}
      if (cs && (cs.display === "none" || cs.visibility === "hidden")) return;
      var w = el.offsetWidth || 0;
      var h = el.offsetHeight || 0;
      if (w > 0 && h > 0) {
        var r = layoutRect(el);
        count++;
        if (r.left < minLeft) minLeft = r.left;
        if (r.top < minTop) minTop = r.top;
        if (r.right > maxRight) maxRight = r.right;
      }
      var children = el.children;
      if (!children) return;
      for (var i = 0; i < children.length; i++) visit(children[i]);
    }

    var roots = root.children || [];
    for (var i = 0; i < roots.length; i++) visit(roots[i]);
    if (!count) return;
    // Small breathing room for drop-shadows and emoji; offsetTop is relative
    // to the zero-height root sitting at the bottom edge of the window.
    var PAD = 6;
    var rawW = side === "right" ? virtualW - minLeft : maxRight;
    var rawH = -minTop;
    var w = Math.max(1, Math.ceil((rawW + PAD) / 4) * 4);
    var h = Math.max(1, Math.ceil((rawH + PAD) / 4) * 4);
    var key = side + ":" + w + ":" + h;
    if (key === lastBoundsKey) return;
    lastBoundsKey = key;
    rawSend({ type: "bounds", side: side, w: w, h: h });
  }

  function handleMessage(msg) {
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "init") {
      replaceStorage(msg.storage);
      applyState(msg.state);
      hostFocused = msg.focused !== false;
      hostVisible = msg.visible !== false;
      startBundle();
      return;
    }
    if (msg.type === "state") {
      applyState(msg.state);
      if (started) {
        var copy = effects.slice();
        for (var i = 0; i < copy.length; i++) {
          try { copy[i](); } catch (e) {}
        }
      }
      return;
    }
    if (msg.type === "focus") {
      setFocused(msg.focused);
      return;
    }
    if (msg.type === "visibility") {
      setVisible(msg.visible);
      return;
    }
    if (msg.type === "storageSync") {
      replaceStorage(msg.storage);
      return;
    }
    if (msg.type === "fetchHead") {
      fetchParts[msg.id] = { ok: msg.ok, status: msg.status, error: msg.error, chunks: [] };
      return;
    }
    if (msg.type === "fetchChunk") {
      var part = fetchParts[msg.id];
      if (part) part.chunks.push(String(msg.data || ""));
      return;
    }
    if (msg.type === "fetchEnd") {
      var whole = fetchParts[msg.id];
      delete fetchParts[msg.id];
      var pendingChunked = pendingFetch.get(msg.id);
      if (!pendingChunked || !whole) return;
      pendingFetch.delete(msg.id);
      pendingChunked.resolve(makeResponse({
        ok: whole.ok,
        status: whole.status,
        error: whole.error,
        text: whole.chunks.join("")
      }));
      return;
    }
    if (msg.type === "fetchRes") {
      var pending = pendingFetch.get(msg.id);
      if (!pending) return;
      pendingFetch.delete(msg.id);
      pending.resolve(makeResponse(msg));
      return;
    }
    if (msg.type === "pickResult") {
      var pickInput = window.__x2aiPickReq && window.__x2aiPickReq[msg.reqId];
      if (window.__x2aiPickReq) delete window.__x2aiPickReq[msg.reqId];
      if (!pickInput) return;
      var picked = [];
      var list = Array.isArray(msg.files) ? msg.files : [];
      for (var pi = 0; pi < list.length; pi++) {
        var pf = list[pi];
        if (!pf || typeof pf.data !== "string") continue;
        var rawBin;
        try { rawBin = atob(pf.data); } catch (e) { continue; }
        var rawBytes = new Uint8Array(rawBin.length);
        for (var bi = 0; bi < rawBin.length; bi++) rawBytes[bi] = rawBin.charCodeAt(bi);
        (function (bytes, item) {
          picked.push({
            name: String(item.name || "file"),
            webkitRelativePath: String(item.relPath || item.name || ""),
            arrayBuffer: function () { return Promise.resolve(bytes.buffer.slice(0)); }
          });
        })(rawBytes, pf);
      }
      try { Object.defineProperty(pickInput, "files", { value: picked, configurable: true }); }
      catch (e) { try { pickInput.files = picked; } catch (e2) {} }
      try { pickInput.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {}
      return;
    }
    if (msg.type === "event") {
      if (!started) pendingEvents.push(msg);
      else dispatchEvent(msg.name, msg.event);
      return;
    }
  }

  window.__x2aiPickSeq = 0;
  window.__x2aiPickReq = {};
  try {
    var __origInputClick = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () {
      if (this && this.type === "file") {
        var reqId = "pick" + (++window.__x2aiPickSeq);
        window.__x2aiPickReq[reqId] = this;
        rawSend({ type: "pick", reqId: reqId, dir: !!this.webkitdirectory, accept: String(this.accept || ""), multiple: !!this.multiple });
        return;
      }
      return __origInputClick.apply(this, arguments);
    };
  } catch (e) {}

  window.addEventListener("opencode:message", function (ev) {
    var msg = ev && ev.detail !== undefined ? ev.detail : (ev && ev.data);
    if (typeof msg === "string") {
      try { msg = JSON.parse(msg); } catch (e) { return; }
    }
    if (msg && msg.payload && !msg.type) msg = msg.payload;
    handleMessage(msg);
  });

  function hello() {
    return rawSend({ type: "hello" });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hello);
  }
  hello();
  setTimeout(hello, 120);
  setTimeout(hello, 600);
`;

const PAGE_HTML =
  '<!doctype html><html><head><meta charset="utf-8"><title>x2ai avatar</title>' +
  '<style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent!important;}' +
  'body{pointer-events:none;}</style></head><body><script>(function(){var BUNDLE=' +
  safeJson(BUNDLE) +
  ';\n' +
  RUNTIME +
  '\n})();</script></body></html>';

module.exports = plugin.defineWindow((ctx) => {
  const Embeds = ctx.GetService("Embeds");
  const Http = ctx.GetService("Http");
  const Sessions = ctx.GetService("Sessions");
  const Layout = ctx.GetService("Layout");
  const Store = ctx.GetService("Store");
  const Server = ctx.GetService("Server");
  const App = ctx.GetService("App");
  const Images = ctx.GetService("Images");
  let Clipboard = null;
  try { Clipboard = ctx.GetService("Clipboard"); } catch (e) {}

  if (!Embeds || !Embeds.Available || !Embeds.Available()) return;

  const store = Store.Value(STORE_NAME, {});
  const redraw = ctx.CreateSignal();
  // Start tiny so the transparent embed never covers app chrome before the
  // GUI reports its own visible bounds.
  const geometry = { side: "left", w: 1, h: 1 };
  let embedId = null;
  let ready = false;
  let begun = false;
  let disposed = false;
  let sized = false;
  let embedGen = 0;
  let focused = true;
  let visible = true;
  let lastStateKey = "";
  let lastStorageKey = "";
  let overlaySlot = null;
  let visual = null;
  let visualVer = 0;
  let panelState = null;
  let panelVer = 0;
  let openSelect = null;
  const fieldEditors = new Map();
  const panelFieldIds = new Set();
  let shownMain = null;
  let previousMain = null;
  let shownSub = null;
  let hoverMain = false;
  let hoverControls = {};
  let hoverLinger = false;
  let hoverToken = 0;
  const imageCache = new Map();

  ctx.Disposing.Connect(() => {
    disposed = true;
    if (embedId && Embeds && Embeds.Close) {
      try { Embeds.Close(embedId); } catch (e) {}
    }
    embedId = null;
  });

  function post(payload) {
    if (!embedId || !ready) return false;
    try { return Embeds.PostMessage(embedId, payload); } catch (e) { return false; }
  }

  function currentState() {
    let current = null;
    let open = [];
    let sideOpen = false;
    try {
      const session = Sessions.Routed();
      if (session && session.id) {
        current = {
          id: session.id,
          directory: session.directory || "",
          title: session.title || "",
          parentID: session.parentId || undefined,
          parent: session.parentId || undefined
        };
      }
    } catch (e) {}
    try {
      const list = Sessions.Open() || [];
      open = list.map((s) => ({
        id: s.id,
        key: s.id,
        directory: s.directory || "",
        title: s.title || "",
        parentID: s.parentId || undefined,
        parent: s.parentId || undefined
      }));
    } catch (e) {}
    try {
      if (current) sideOpen = !!Layout.RegionOpen(current.id);
    } catch (e) {}
    return { current: current, open: open, sideOpen: sideOpen };
  }

  function pushState(force) {
    if (!ready) return;
    const state = currentState();
    const key = JSON.stringify(state);
    if (!force && key === lastStateKey) return;
    lastStateKey = key;
    post({ type: "state", state: state });
  }

  function pushStorage(force) {
    if (!ready) return;
    let value = {};
    try { value = store.Get() || {}; } catch (e) {}
    const key = JSON.stringify(value);
    if (!force && key === lastStorageKey) return;
    lastStorageKey = key;
    post({ type: "storageSync", storage: value });
  }

  function sendInit() {
    if (!ready || !embedId) return;
    let storage = {};
    try { storage = store.Get() || {}; } catch (e) {}
    lastStorageKey = JSON.stringify(storage);
    const state = currentState();
    lastStateKey = JSON.stringify(state);
    post({
      type: "init",
      storage: storage,
      state: state,
      focused: focused,
      visible: visible
    });
  }

  function imageFor(src) {
    if (!src || typeof src !== "string" || !Images || !Images.Load) return null;
    let item = imageCache.get(src);
    if (item) return item;
    try {
      const id = Images.Load(src);
      if (id) {
        item = { id: id };
        imageCache.set(src, item);
        return item;
      }
    } catch (e) {}
    return null;
  }

  function imageStatus(item) {
    if (!item || !Images || !Images.State) return "";
    try { return String(Images.State(item.id).status || ""); } catch (e) { return ""; }
  }

  function callAction(name, arg) {
    if (!embedId || !ready) return;
    const expr = arg === undefined
      ? "window.__x2aiNativeAction&&window.__x2aiNativeAction(" + JSON.stringify(String(name)) + ")"
      : "window.__x2aiNativeAction&&window.__x2aiNativeAction(" + JSON.stringify(String(name)) + "," + JSON.stringify(arg) + ")";
    const id = embedId;
    task.spawn(async () => {
      try { await Embeds.EvalAsync(id, expr); } catch (e) {}
    });
  }

  function callSetting(name, value) {
    if (!embedId || !ready) return;
    const expr = "window.__x2aiNativeSetting&&window.__x2aiNativeSetting(" +
      JSON.stringify(String(name)) + "," + JSON.stringify(value) + ")";
    const id = embedId;
    task.spawn(async () => {
      try { await Embeds.EvalAsync(id, expr); } catch (e) {}
      redraw.Fire();
    });
  }

  function callPanelAction(id, type, value) {
    if (!embedId || !ready) return;
    const args = JSON.stringify(String(id)) + "," + JSON.stringify(String(type || "click")) + "," +
      (value === undefined ? "undefined" : JSON.stringify(value));
    const expr = "window.__x2aiNativePanelAction&&window.__x2aiNativePanelAction(" + args + ")";
    const eid = embedId;
    task.spawn(async () => {
      try { await Embeds.EvalAsync(eid, expr); } catch (e) {}
    });
  }

  function panelLayoutFromStyle(st) {
    const out = {};
    if (!st) return out;
    const nums = ["w", "h", "minW", "minH", "maxW", "maxH", "grow", "pad", "px", "py", "pt", "pr", "pb", "pl", "m", "mx", "my", "mt", "mr", "mb", "ml", "opacity"];
    for (const k of nums) if (st[k] !== undefined) out[k] = st[k];
    if (st.shrink === false) out.shrink = false;
    if (st.w !== undefined) out.w = st.w;
    if (st.h !== undefined) out.h = st.h;
    if (typeof out.w === "number") delete out.grow;
    return out;
  }

  function panelBoxFromStyle(st, key) {
    const out = panelLayoutFromStyle(st);
    out.key = key;
    if (!st) return out;
    if (st.gap !== undefined) out.gap = st.gap;
    if (st.align !== undefined) out.align = st.align;
    if (st.justify !== undefined) out.justify = st.justify;
    if (st.wrap) out.wrap = true;
    if (st.fill) out.fill = ui.hex(st.fill);
    if (st.border) out.border = ui.hex(st.border);
    if (st.borderWidth !== undefined) out.borderWidth = st.borderWidth;
    if (st.radius !== undefined) out.radius = st.radius;
    if (st.clip) out.clip = true;
    if (st.scrollY) out.scrollY = true;
    if (st.cursor) out.cursor = st.cursor;
    if (st.color) out.color = ui.hex(st.color);
    return out;
  }

  function panelTextFromNode(n, key) {
    const out = panelLayoutFromStyle(n);
    out.key = key;
    out.size = Number(n.size) || 12;
    out.weight = n.weight || "regular";
    out.lineHeight = Number(n.lineHeight) || Math.round((Number(n.size) || 12) * 1.35);
    out.color = ui.hex(n.color || "#e6e6e6");
    if (n.mono) out.mono = true;
    if (n.noWrap) out.noWrap = true; else out.wrap = true;
    if (n.truncate) out.truncate = true;
    if (n.textAlign === "center" || n.textAlign === "right") out.textAlign = n.textAlign === "right" ? "end" : "center";
    return out;
  }

  function panelBreakToken(s, maxLen) {
    const txt = String(s || "");
    if (!txt) return txt;
    let changed = false;
    const out = txt.replace(/\S{25,}/g, (m) => {
      changed = true;
      const lines = [];
      for (let i = 0; i < m.length; i += maxLen) lines.push(m.slice(i, i + maxLen));
      return lines.join("\n");
    });
    return changed ? out : txt;
  }

  function renderPanelNode(n, key) {
    if (!n) return null;
    const kind = String(n.k || "");
    if (kind === "text") {
      const txt = String(n.text || "");
      if (n.wrap !== false && !n.noWrap && !n.truncate && txt.length > 24) {
        const broken = panelBreakToken(txt, n.mono ? 24 : 28);
        if (broken !== txt) {
          const lines = broken.split("\n");
          const box = panelBoxFromStyle(n, key);
          box.align = "stretch";
          if (box.gap === undefined) box.gap = 0;
          const kids = [];
          for (let i = 0; i < lines.length; i++) {
            const lp = panelTextFromNode(n, key + "-l" + i);
            if (lp.w !== undefined) delete lp.w;
            kids.push(ui.text(lines[i], lp));
          }
          return ui.col(box, kids);
        }
      }
      return ui.text(txt, panelTextFromNode(n, key));
    }
    if (kind === "box") {
      const st = n.style || {};
      const p = panelBoxFromStyle(st, key);
      if (n.dis) p.disabled = true;
      if (n.tip) p.help = n.tip;
      if (n.act) {
        p.role = "button";
        p.cursor = n.dis ? "not-allowed" : "pointer";
        p.label = n.tip || "button";
        if (!n.dis) p.onPress = () => callPanelAction(n.act, "click");
      }
      if (n.hov) {
        p.onHover = (e) => callPanelAction(n.id, "hover", !!(e && e.entered));
      }
      if (n.ct && !st.row) {
        p.align = p.align || "center";
        p.justify = p.justify || "center";
      }
      const kids = [];
      const arr = Array.isArray(n.kids) ? n.kids : [];
      for (let i = 0; i < arr.length; i++) {
        const ch = arr[i];
        if (!ch) continue;
        const ck = (ch.id ? "k-" + ch.id : key + "-" + i);
        const node = renderPanelNode(ch, ck);
        if (node) kids.push(node);
      }
      const node = st.row ? ui.row(p, kids) : ui.col(p, kids);
      const as = st.alignSelf;
      if (as === "start" || as === "center" || as === "end") {
        return ui.row({
          key: key + "-as",
          w: "100%",
          align: as,
          justify: as
        }, [node]);
      }
      return node;
    }
    if (kind === "spacer" || kind === "br") {
      return ui.box({ key: key, w: 1, h: kind === "br" ? 4 : 2 });
    }
    if (kind === "hr" || kind === "divider") {
      const st = n.style || {};
      const out = { key: key, w: "100%", h: 1, fill: ui.hex((st.border) || "#ffffff1f") };
      if (st.mt !== undefined) out.mt = st.mt;
      if (st.mb !== undefined) out.mb = st.mb;
      if (st.m !== undefined) { out.mt = st.m; out.mb = st.m; }
      return ui.box(out);
    }
    if (kind === "check") {
      const st = n.style || {};
      const w = Math.max(10, Number(n.w) || 13);
      const h = Math.max(10, Number(n.h) || 13);
      const p = {
        key: key, w: w, h: h, radius: 3,
        border: ui.hex(n.checked ? "#5b8dee" : "#ffffff55"),
        borderWidth: 1,
        fill: ui.hex(n.checked ? "#5b8dee" : "#00000000"),
        center: true, cursor: n.dis ? "not-allowed" : "pointer",
        role: "checkbox", label: ""
      };
      if (n.dis) p.disabled = true;
      if (n.tip) p.help = n.tip;
      if (!n.dis) p.onPress = () => callPanelAction(n.id, "click");
      if (st.shrink === false) p.shrink = false;
      if (st.ml !== undefined) p.ml = st.ml;
      if (st.mr !== undefined) p.mr = st.mr;
      if (st.mt !== undefined) p.mt = st.mt;
      if (st.mb !== undefined) p.mb = st.mb;
      if (st.m !== undefined) { p.mt = st.m; p.mb = st.m; }
      const kids = n.checked ? [ui.text("✓", { key: key + "-chk", size: Math.max(8, Math.min(10, h - 4)), color: ui.hex("#ffffff") })] : [];
      return ui.box(p, kids);
    }
    if (kind === "range") {
      const st = n.style || {};
      const min = Number(n.min) || 0;
      const max = Number(n.max) || 100;
      const step = Number(n.step) || 1;
      const raw = Number(n.value);
      const val = isFinite(raw) ? raw : min;
      const pct = max > min ? Math.max(0, Math.min(1, (val - min) / (max - min))) : 0;
      const p = panelLayoutFromStyle(st);
      p.key = key;
      p.h = Math.max(14, Number(p.h) || 16);
      p.justify = "center";
      p.align = "stretch";
      p.cursor = "pointer";
      p.role = "slider";
      p.onDrag = (e) => {
        if (!e || typeof e.fx !== "number") return;
        let v = min + (max - min) * Math.max(0, Math.min(1, e.fx));
        if (step > 0) v = min + Math.round((v - min) / step) * step;
        const text = String(Number(v.toFixed(6)));
        if (e.phase === "up") callPanelAction(n.id, "change", text);
        else callPanelAction(n.id, "input", text);
      };
      const pctText = (pct * 100).toFixed(2) + "%";
      return ui.box(p, [
        ui.box({ key: key + "-track", w: "100%", h: 4, radius: 2, fill: ui.hex("#ffffff26") }, [
          ui.box({ key: key + "-fill", w: pctText, h: 4, radius: 2, fill: ui.hex("#5b8dee") }, [
            ui.box({ key: key + "-thumb", pin: { right: -5, top: -3 }, w: 10, h: 10, radius: 5, fill: ui.hex("#5b8dee") })
          ])
        ])
      ]);
    }
    if (kind === "field") {
      const st = n.style || {};
      const value = String(n.value === undefined || n.value === null ? "" : n.value);
      let ent = fieldEditors.get(n.id);
      if (!ent) {
        let ed = null;
        try { ed = ctx.CreateEditor(value); } catch (e) { ed = null; }
        if (!ed) return null;
        ent = { editor: ed, pageValue: value, sent: value, wasFocused: false };
        fieldEditors.set(n.id, ent);
      } else {
        let focused = false;
        try { focused = !!ent.editor.Focused(); } catch (e) {}
        if (!focused && value !== ent.pageValue) {
          try { ent.editor.SetText(value); } catch (e) {}
          ent.pageValue = value;
          ent.sent = value;
        }
      }
      panelFieldIds.add(n.id);
      const wrap = panelBoxFromStyle(st, key + "-wrap");
      wrap.align = "stretch";
      wrap.justify = "center";
      if (n.multiline && !wrap.minH) wrap.minH = 104;
      const baseFp = {
        key: key + "-field",
        editor: ent.editor,
        multiline: !!n.multiline,
        disabled: !!n.dis,
        placeholder: n.placeholder ? String(n.placeholder) : undefined,
        w: "100%",
        grow: 1,
        onSubmit: (e) => {
          const text = String((e && e.text !== undefined ? e.text : ent.editor.Text()) || "");
          ent.sent = text;
          ent.pageValue = text;
          callPanelAction(n.id, "keydown", "Enter");
          callPanelAction(n.id, "change", text);
        }
      };
      const variants = [
        { variant: "bare" },
        { variant: "bare", size: "normal" },
        { variant: "default", size: "small" },
        { variant: "default" },
        { size: "small" },
        {}
      ];
      let fieldNode = null;
      for (const extra of variants) {
        try { fieldNode = ui.field(Object.assign({}, baseFp, extra)); break; }
        catch (e) { fieldNode = null; }
      }
      if (!fieldNode) return null;
      return ui.box(wrap, [fieldNode]);
    }
    if (kind === "select") {
      const st = n.style || {};
      const p = panelBoxFromStyle(st, key);
      if (!p.w && st.width === undefined) p.w = "100%";
      const opts = [];
      const list = Array.isArray(n.options) ? n.options : [];
      for (const o of list) opts.push({ value: String(o.value), label: String(o.label) });
      const value = String(n.value === undefined || n.value === null ? "" : n.value);
      let currentLabel = "";
      for (const o of opts) { if (o.value === value) { currentLabel = o.label; break; } }
      if (!currentLabel) currentLabel = (opts[0] && opts[0].label) || value;
      const colorHex = (n.textStyle && n.textStyle.color) || st.color || "#e6e6e6";
      const sz = Math.max(9, Number(n.textStyle && n.textStyle.size) || 11);
      const selP = Object.assign(p, {
        row: undefined, align: "center", justify: "between",
        role: "button", label: currentLabel, cursor: n.dis ? "not-allowed" : "pointer"
      });
      if (n.dis) selP.disabled = true;
      else selP.onPress = () => {
        openSelect = (openSelect && openSelect.id === n.id) ? null : n;
        redraw.Fire();
      };
      return ui.row(selP, [
        ui.text(currentLabel, { key: key + "-lbl", size: sz, color: ui.hex(colorHex), noWrap: true, truncate: true, grow: 1 }),
        ui.text("▾", { key: key + "-car", size: 10, color: ui.hex(colorHex), noWrap: true })
      ]);
    }
    if (kind === "pre") {
      const st = n.style || {};
      const p = panelBoxFromStyle(st, key);
      p.w = p.w || "100%";
      p.scrollY = true;
      p.pad = p.pad !== undefined ? p.pad : 6;
      const txt = panelTextFromNode(n.textStyle || n, key + "-pre-t");
      txt.mono = true;
      txt.size = Math.max(8, Number(txt.size) || 9);
      txt.lineHeight = Number(txt.lineHeight) || 12;
      txt.wrap = true;
      delete txt.truncate;
      delete txt.noWrap;
      return ui.box(p, [ui.text(String(n.value !== undefined ? n.value : (n.text || "")), txt)]);
    }
    return null;
  }

  function scheduleHoverClear() {
    const tok = ++hoverToken;
    task.spawn(async () => {
      await task.wait(0.2);
      if (tok !== hoverToken) return;
      if (hoverMain) return;
      for (const k in hoverControls) {
        if (hoverControls[k]) return;
      }
      if (hoverLinger) {
        hoverLinger = false;
        redraw.Fire();
      }
    });
  }

  function setHoverMain(on) {
    hoverMain = !!on;
    if (on) hoverLinger = true;
    else scheduleHoverClear();
    redraw.Fire();
  }

  function setHoverControl(id, on) {
    hoverControls[id] = !!on;
    if (on) hoverLinger = true;
    else scheduleHoverClear();
    redraw.Fire();
  }

  function handleBounds(payload) {
    const side = payload.side === "right" ? "right" : "left";
    const w = Math.max(1, Math.min(2000, Math.ceil(Number(payload.w) || 0)));
    const h = Math.max(1, Math.min(1600, Math.ceil(Number(payload.h) || 0)));
    if (side === geometry.side && w === geometry.w && h === geometry.h) return;
    geometry.side = side;
    geometry.w = w;
    geometry.h = h;
    sized = true;
  }

  function startDrain(gen, id) {
    const DRAIN = "(function(){try{if(window.__x2aiPumpTimers)window.__x2aiPumpTimers();}catch(e){}try{if(window.__x2aiNativePublish)window.__x2aiNativePublish();}catch(e){}return JSON.stringify(window.__opencodeBridge && window.__opencodeBridge.drain ? window.__opencodeBridge.drain() : []);})()";
    task.spawn(async () => {
      while (!disposed && embedGen === gen && embedId === id) {
        await task.wait(0.003);
        if (disposed || embedGen !== gen || embedId !== id) break;
        let raw;
        try {
          raw = await Embeds.EvalAsync(id, DRAIN);
        } catch (e) {
          continue;
        }
        if (typeof raw !== "string" || raw.length < 3) continue;
        let list;
        try { list = JSON.parse(raw); } catch (e) { continue; }
        if (!Array.isArray(list)) continue;
        for (const item of list) {
          let payload = item;
          if (typeof payload === "string") {
            try { payload = JSON.parse(payload); } catch (e) { continue; }
          }
          handleMessage(id, payload);
        }
      }
    });
  }

  function handleFetch(payload) {
    task.spawn(async () => {
      let response;
      try {
        const request = {
          url: String(payload.url || ""),
          method: String(payload.method || "GET").toUpperCase()
        };
        if (payload.headers && typeof payload.headers === "object") request.headers = payload.headers;
        if (payload.body !== undefined && payload.body !== null) request.body = String(payload.body);
        response = await Http.FetchAsync(request);
      } catch (e) {
        response = { ok: false, status: 0, text: "", error: String((e && e.message) || e) };
      }
      let text = "";
      if (response && typeof response.text === "string") text = response.text;
      else if (response && response.json !== undefined) {
        try { text = JSON.stringify(response.json); } catch (e) { text = ""; }
      }
      const base = {
        id: payload.id,
        ok: !!(response && response.ok),
        status: Number(response && response.status) || 0,
        error: response && response.error ? String(response.error) : undefined
      };
      // Packs are >1 MiB of JSON; Embeds.PostMessage cannot be relied on for
      // a single huge payload, so send large bodies in paced 32k chunks.
      if (text.length <= 32000) {
        post({ type: "fetchRes", ...base, text: text });
      } else {
        post({ type: "fetchHead", ...base });
        const CHUNK = 32000;
        let sent = 0;
        let offset = 0;
        while (offset < text.length) {
          let end = Math.min(text.length, offset + CHUNK);
          const code = text.charCodeAt(end - 1);
          if (end < text.length && code >= 0xd800 && code <= 0xdbff) end++;
          post({ type: "fetchChunk", id: payload.id, data: text.slice(offset, end) });
          offset = end;
          sent++;
          if (sent % 8 === 0) await task.wait(0);
        }
        post({ type: "fetchEnd", id: payload.id });
      }
    });
  }

  function handlePick(payload) {
    const reqId = String(payload.reqId || "");
    if (!reqId) return;
    task.spawn(async () => {
      const out = [];
      try {
        const Files = ctx.GetService("Files");
        const node = require("fs");
        const pathMod = require("path");
        if (payload.dir) {
          const dirPath = await Files.PickDirectoryAsync({ title: "Выберите папку пака" });
          if (dirPath) {
            const rootName = pathMod.basename(dirPath);
            const walk = (dir, rel) => {
              const names = node.readdirSync(dir, { withFileTypes: true });
              for (const ent of names) {
                const full = pathMod.join(dir, ent.name);
                const sub = rel ? rel + "/" + ent.name : ent.name;
                if (ent.isDirectory()) {
                  if (!ent.name.startsWith(".")) walk(full, sub);
                } else if (ent.isFile() && !ent.name.startsWith(".")) {
                  if (!/\.(png|jpe?g|webp|json)$/i.test(ent.name)) continue;
                  out.push({ path: full, rel: rootName + "/" + sub });
                }
              }
            };
            try { walk(dirPath, ""); } catch (e) {}
          }
        } else {
          const picked = await Files.PickFileAsync({
            title: "Выберите файл",
            multiple: !!payload.multiple,
            filters: [{ name: "Файлы", extensions: ["png", "webp", "jpeg", "jpg", "json"] }]
          });
          if (Array.isArray(picked)) {
            for (const full of picked) out.push({ path: full, rel: pathMod.basename(full) });
          }
        }
        const files = [];
        for (const item of out) {
          try {
            const buf = node.readFileSync(item.path);
            files.push({ name: pathMod.basename(item.path), relPath: item.rel || pathMod.basename(item.path), data: buf.toString("base64") });
          } catch (e) {}
        }
        post({ type: "pickResult", reqId: reqId, files: files });
      } catch (e) {
        try { post({ type: "pickResult", reqId: reqId, files: [], error: String((e && e.message) || e) }); } catch (e2) {}
      }
    });
  }

  function handleStorage(payload) {
    const key = String(payload.key || "");
    if (!key) return;
    let cur = {};
    try { cur = Object.assign({}, store.Get() || {}); } catch (e) {}
    if (payload.value === null || payload.value === undefined) delete cur[key];
    else cur[key] = String(payload.value);
    try { store.Set(cur); } catch (e) {}
  }

  function handleMessage(id, payload) {
    if (!id || typeof id !== "string") return;
    if (embedId && id !== embedId) return;
    if (!embedId) {
      embedId = id;
      redraw.Fire();
    }
    if (!payload || typeof payload !== "object") return;
    if (payload.type === "preload") {
      const frames = Array.isArray(payload.frames) ? payload.frames : [];
      for (const src of frames) {
        if (typeof src === "string" && src) imageFor(src);
      }
      redraw.Fire();
      return;
    }
    if (payload.type === "visual") {
      visual = payload.visual || null;
      visualVer++;
      redraw.Fire();
      return;
    }
    if (payload.type === "panel") {
      panelState = payload.panel || null;
      if (!panelState) openSelect = null;
      panelVer++;
      if (!panelState) {
        for (const ent of fieldEditors.values()) {
          try { ent.editor.Blur(); } catch (e) {}
        }
        fieldEditors.clear();
        panelFieldIds.clear();
      }
      redraw.Fire();
      return;
    }
    if (payload.type === "hello") {
      if (!ready) {
        ready = true;
        sendInit();
      } else {
        // Repeated hello after a reload: resend the snapshot.
        sendInit();
      }
      return;
    }
    if (payload.type === "clipboard") {
      try { if (Clipboard && Clipboard.CopyText) Clipboard.CopyText(String(payload.text || "")); } catch (e) {}
      return;
    }
    if (payload.type === "fetch") return handleFetch(payload);
    if (payload.type === "pick") return handlePick(payload);
    if (payload.type === "storage") return handleStorage(payload);
    if (payload.type === "bounds") return handleBounds(payload);
    if (payload.type === "bootError") {
      try { console.error("x2ai-avatar embed boot failed:", payload.error); } catch (e) {}
      return;
    }
  }

  try {
    Embeds.Message.Connect(function (id, payload) {
      handleMessage(id, payload);
    });
  } catch (e) {}

  try {
    store.Changed.Connect(() => {
      pushStorage(false);
    });
  } catch (e) {}

  try {
    Sessions.RoutedChanged.Connect(() => pushState(false));
    Sessions.Changed.Connect(() => pushState(false));
  } catch (e) {}

  try {
    ctx.FocusChanged.Connect((value) => {
      const next = !!value;
      if (next === focused) return;
      focused = next;
      post({ type: "focus", focused: focused });
    });
  } catch (e) {}

  try {
    App.VisibilityChanged.Connect((value) => {
      const next = !!value;
      if (next === visible) return;
      visible = next;
      post({ type: "visibility", visible: visible });
    });
  } catch (e) {}

  try {
    const events = Server.OnEvent("session.");
    events.Connect((event) => {
      if (!event) return;
      post({
        type: "event",
        name: event.type,
        event: { data: event.data }
      });
    });
  } catch (e) {}

  // Глобальные горячие клавиши оригинала: mod+shift+M/S/A.
  try {
    if (ctx.AddCommand) {
      const hotOn = () => !!(visual && visual.enabled && visual.settings && visual.settings.keys !== false);
      const bind = (id, title, key) => {
        ctx.AddCommand({
          id: id,
          title: title,
          hidden: true,
          editable: false,
          bind: "mod+shift+" + key,
          enabled: hotOn,
          run: function () { if (!hotOn()) return false; callAction("hk-" + key); return true; }
        });
      };
      bind("x2ai-mute", "x2ai: переключить режим звука", "m");
      bind("x2ai-stop", "x2ai: остановить озвучку", "s");
      bind("x2ai-panel", "x2ai: открыть/закрыть настройки", "a");
    }
  } catch (e) {}

  overlaySlot = ctx.AddSlot({
    id: "x2ai-avatar-overlay",
    at: "window.overlay",
    order: 100,
    render(view) {
      const v = visual;
      const mainItem = v && v.main ? imageFor(v.main.src) : null;
      const subItem = v && v.sub ? imageFor(v.sub.src) : null;
      const mainStatus = imageStatus(mainItem);
      const subStatus = imageStatus(subItem);
      if (!v || !v.main) {
        shownMain = null;
        previousMain = null;
      } else if (mainItem && mainStatus === "loaded") {
        const nextKey = String(v.voiceKey || "");
        if (shownMain && shownMain.item && shownMain.item.id !== mainItem.id && shownMain.voiceKey === nextKey) {
          previousMain = { item: shownMain.item, visual: v.main };
        } else if (shownMain && shownMain.voiceKey !== nextKey) {
          previousMain = null;
        }
        shownMain = { item: mainItem, visual: v.main, voiceKey: nextKey };
      }
      if (!v || !v.sub) {
        shownSub = null;
      } else if (subItem && subStatus === "loaded") {
        shownSub = { item: subItem, visual: v.sub };
      }
      const imgKey = mainStatus + "/" + subStatus;
      return view.Memo(
        "x2ai-avatar-native",
        String(redraw.Version()) + ":" + visualVer + ":" + panelVer + ":" + embedId + ":" + imgKey,
        () => {
          const children = [];
          if (embedId) {
            // Headless WebView: logic, speech bridge, settings and frame
            // snapshots live there. Keep it in the tree so timers run, but
            // invisible at 1x1: native embeds are opaque black on macOS.
            children.push(ui.box({
              key: "x2ai-engine",
              pin: { left: 0, bottom: 0 },
              w: 1,
              h: 1,
              opacity: 0,
              disabled: true
            }, [
              ui.embed({
                key: "x2ai-engine-embed",
                embed: embedId,
                w: 1,
                h: 1,
                radius: 0,
                opacity: 0,
                label: "x2ai engine"
              })
            ]));
          }
          const cur = visual;
          if (cur) {
            const side = cur.side === "right" ? "right" : "left";
            const pinAt = (x, bottom) => side === "right" ? { right: Math.max(0, x), bottom: Math.max(0, bottom) } : { left: Math.max(0, x), bottom: Math.max(0, bottom) };
            if (shownMain && shownMain.visual && shownMain.item) {
              const m = shownMain.visual;
              const mSide = m.side === "right" ? "right" : "left";
              const mPin = (x, bottom) => mSide === "right" ? { right: Math.max(0, x), bottom: Math.max(0, bottom) } : { left: Math.max(0, x), bottom: Math.max(0, bottom) };
              // Предыдущий кадр отдельным слоем под текущим: смена текстуры
              // ui.image иногда даёт пустой кадр, а так старый рот остаётся на
              // месте до отрисовки нового (силуэт того же персонажа совпадает).
              if (previousMain && previousMain.item) {
                children.push(ui.box({
                  key: "x2ai-main-prev",
                  pin: mPin(m.x, m.bottom),
                  w: Math.max(1, m.w),
                  h: Math.max(1, m.h),
                  offset: { x: m.dx || 0, y: m.dy || 0 },
                  rotate: m.rotate || 0,
                  scale: Math.abs(m.scale || 1),
                  opacity: m.opacity === undefined ? 1 : m.opacity
                }, [
                  ui.image({
                    key: "x2ai-main-prev-img",
                    image: previousMain.item.id,
                    w: Math.max(1, m.w),
                    h: Math.max(1, m.h),
                    fit: "fill",
                    radius: 0
                  })
                ]));
              }
              children.push(ui.box({
                key: "x2ai-main",
                pin: mPin(m.x, m.bottom),
                w: Math.max(1, m.w),
                h: Math.max(1, m.h),
                offset: { x: m.dx || 0, y: m.dy || 0 },
                rotate: m.rotate || 0,
                scale: Math.abs(m.scale || 1),
                opacity: m.opacity === undefined ? 1 : m.opacity,
                role: "button",
                label: "x2ai avatar",
                cursor: "pointer",
                onPress: () => callAction("char"),
                onHover: (e) => setHoverMain(!!(e && e.entered))
              }, [
                ui.image({
                  key: "x2ai-main-img",
                  image: shownMain.item.id,
                  w: Math.max(1, m.w),
                  h: Math.max(1, m.h),
                  fit: "fill",
                  radius: 0
                })
              ]));
            }
            if (shownSub && shownSub.visual && shownSub.item) {
              const s = shownSub.visual;
              const sSide = s.side === "right" ? "right" : "left";
              const sPin = (x, bottom) => sSide === "right" ? { right: Math.max(0, x), bottom: Math.max(0, bottom) } : { left: Math.max(0, x), bottom: Math.max(0, bottom) };
              children.push(ui.box({
                key: "x2ai-sub",
                pin: sPin(s.x, s.bottom),
                w: Math.max(1, s.w),
                h: Math.max(1, s.h),
                offset: { x: s.dx || 0, y: s.dy || 0 },
                rotate: s.rotate || 0,
                scale: Math.abs(s.scale || 1),
                opacity: s.opacity === undefined ? 1 : s.opacity
              }, [
                ui.image({
                  key: "x2ai-sub-img",
                  image: shownSub.item.id,
                  w: Math.max(1, s.w),
                  h: Math.max(1, s.h),
                  fit: "fill",
                  radius: 0
                })
              ]));
            }
            if (cur.bubble && cur.bubble.text) {
              const b = cur.bubble;
              children.push(ui.box({
                key: "x2ai-bubble",
                pin: pinAt(b.x, b.bottom),
                w: Math.max(80, b.w),
                maxW: 280,
                fill: ui.hex("#252a36e6"),
                border: ui.hex("#8fb4ff52"),
                borderWidth: 1,
                radius: 10,
                pad: 7,
                role: "button",
                label: "Скрыть подсказку",
                cursor: "pointer",
                onPress: () => callAction("bubble")
              }, [
                ui.text(String(b.text), {
                  size: 11,
                  lineHeight: 15,
                  color: ui.hex("#eef3ffee"),
                  wrap: true
                })
              ]));
            }
            if (cur.zzz && cur.zzz.visible !== false) {
              const z = cur.zzz;
              children.push(ui.box({
                key: "x2ai-zzz",
                pin: pinAt(z.x, z.bottom),
                w: Math.max(8, z.w || 10),
                h: Math.max(12, z.h || 16),
                opacity: z.opacity === undefined ? 1 : z.opacity
              }, [ui.text(String(z.text || "z"), { key: "x2ai-zzz-t", size: 13, lineHeight: 14, color: ui.hex("#ffffffcc"), noWrap: true })]));
            }
            if (Array.isArray(cur.fx)) {
              for (let fi = 0; fi < cur.fx.length; fi++) {
                const f = cur.fx[fi];
                if (!f) continue;
                if (f.blush) {
                  children.push(ui.box({
                    key: "x2ai-fx-blush-" + fi,
                    pin: pinAt(f.x, f.bottom),
                    w: Math.max(4, f.w), h: Math.max(4, f.h),
                    radius: Math.max(2, Math.min(f.w, f.h) / 2),
                    fill: ui.hex("#ff788c66"),
                    opacity: f.opacity === undefined ? 1 : f.opacity
                  }));
                } else {
                  children.push(ui.box({
                    key: "x2ai-fx-" + fi,
                    pin: pinAt(f.x, f.bottom),
                    w: Math.max(8, f.w), h: Math.max(12, f.h),
                    opacity: f.opacity === undefined ? 1 : f.opacity
                  }, [ui.text(String(f.text || ""), { key: "x2ai-fx-t-" + fi, size: 13, lineHeight: 14, color: ui.hex("#ffffffdd"), noWrap: true })]));
                }
              }
            }
            if (cur.bubble && cur.bubble.tail) {
              children.push(ui.box({
                key: "x2ai-bubble-tail",
                pin: pinAt(cur.bubble.x + 10, Math.max(0, cur.bubble.bottom - 10)),
                w: 14, h: 8,
                row: true, gap: 2, align: "center", justify: "center",
                opacity: 0.8
              }, [
                ui.box({ key: "x2ai-tail-0", w: 7, h: 7, radius: 4, fill: ui.hex("#c8dcffbf") }),
                ui.box({ key: "x2ai-tail-1", w: 5, h: 5, radius: 3, fill: ui.hex("#c8dcffbf") }),
                ui.box({ key: "x2ai-tail-2", w: 3, h: 3, radius: 2, fill: ui.hex("#c8dcffbf") })
              ]));
            }
            const controls = Array.isArray(cur.controls) ? cur.controls : [];
            for (const c of controls) {
              const show = !!c.opaque || hoverMain || hoverLinger || !!hoverControls[c.id];
              if (!show || !c.w || !c.h) continue;
              const kids = [
                ui.text(String(c.glyph || "").replace(/\uFE0F/g, ""), {
                  size: c.id === "adult" ? 8 : 11,
                  color: ui.hex("#dddddd")
                })
              ];
              if (c.slashed) {
                kids.push(ui.box({
                  key: "x2ai-adult-slash",
                  pin: { left: 1, top: 10 },
                  w: 19,
                  h: 2,
                  fill: ui.hex("#ff4d4f"),
                  radius: 1,
                  rotate: 45
                }));
              }
              children.push(ui.box({
                key: "x2ai-ctl-" + c.id,
                pin: pinAt(c.x, c.bottom),
                w: c.w,
                h: c.h,
                fill: ui.hex("#141418c7"),
                border: ui.hex("#ffffff40"),
                borderWidth: 1,
                radius: Math.min(c.w, c.h) / 2,
                center: true,
                role: "button",
                label: c.label || c.action,
                cursor: "pointer",
                onPress: () => callAction(c.action),
                onHover: (e) => setHoverControl(c.id, !!(e && e.entered))
              }, kids));
            }
            for (const c of controls) {
              if (!hoverControls[c.id] || !c.label) continue;
              const tw = Math.max(40, Math.round(String(c.label).length * 6.3 + 18));
              const th = 20;
              const tb = c.bottom + (c.h - th) / 2;
              children.push(ui.box({
                key: "x2ai-ctl-tip-" + c.id,
                pin: pinAt(c.x + c.w + 6, tb),
                w: tw,
                h: th,
                fill: ui.hex("#141418f0"),
                border: ui.hex("#ffffff40"),
                borderWidth: 1,
                radius: 7,
                center: true,
                shadow: "floating"
              }, [
                ui.text(String(c.label), {
                  size: 11,
                  lineHeight: 14,
                  color: ui.hex("#dddddd"),
                  noWrap: true
                })
              ]));
            }
            if (panelState && Array.isArray(panelState.nodes)) {
              const pw = Math.max(140, Number(panelState.w) || 256);
              const pSide = panelState.side === "right" ? "right" : "left";
              const px = Math.max(0, Number(panelState.x) || 0);
              const pb = Math.max(0, Number(panelState.bottom) || 0);
              const pPin = pSide === "right" ? { right: px, bottom: pb } : { left: px, bottom: pb };
              children.push(ui.box({
                key: "x2ai-panel-scrim",
                pin: { left: 0, right: 0, top: 0, bottom: 0 },
                fill: ui.hex("#00000001"),
                onPress: () => callAction("panel", false)
              }));
              panelFieldIds.clear();
              const pKids = [];
              for (let i = 0; i < panelState.nodes.length; i++) {
                const pn = panelState.nodes[i];
                if (!pn) continue;
                const built = renderPanelNode(pn, "x2ai-pn-" + i);
                if (built) pKids.push(built);
              }
              children.push(ui.box({
                key: "x2ai-panel-native",
                pin: pPin,
                w: pw,
                fill: ui.hex("#18181cf7"),
                border: ui.hex("#ffffff20"),
                borderWidth: 1,
                radius: 10,
                pad: 10,
                shadow: "floating",
                color: ui.hex("#e6e6e6"),
                onPress: () => {}
              }, [
                ui.col({ key: "x2ai-panel-col", w: "100%", gap: 0, align: "stretch" }, pKids)
              ]));
              if (openSelect && Array.isArray(openSelect.options) && openSelect.options.length && openSelect.rect) {
                const r = openSelect.rect;
                const ph = Math.max(0, Number(panelState.h) || 0);
                const mw = Math.max(80, Number(r.w) || pw);
                const rowH = 24;
                const mh = Math.min(300, openSelect.options.length * rowH + 8);
                const selBottom = pb + ph - (Number(r.y) || 0) - (Number(r.h) || 0);
                const selTop = pb + ph - (Number(r.y) || 0);
                const below = selBottom - mh - 2;
                const mBottom = (below >= 4 ? below : selTop + 2);
                const mX = pSide === "right"
                  ? Math.max(0, px + pw - (Number(r.x) || 0) - (Number(r.w) || 0))
                  : Math.max(0, px + (Number(r.x) || 0));
                const mPin = pSide === "right" ? { right: mX, bottom: mBottom } : { left: mX, bottom: mBottom };
                const curVal = String(openSelect.value === undefined || openSelect.value === null ? "" : openSelect.value);
                const colorHex = (openSelect.textStyle && openSelect.textStyle.color) || "#e6e6e6";
                const optRows = [];
                for (let oi = 0; oi < openSelect.options.length; oi++) {
                  const o = openSelect.options[oi];
                  const ok = String(o && o.value !== undefined ? o.value : "") === curVal;
                  const kids = [
                    ui.text(String(o && o.label !== undefined ? o.label : ""), {
                      key: "x2ai-sel-opt-t-" + oi, size: 11, color: ui.hex(colorHex), noWrap: true, truncate: true, grow: 1
                    })
                  ];
                  if (ok) kids.push(ui.text("✓", { key: "x2ai-sel-opt-c-" + oi, size: 10, color: ui.hex("#bcd6ff") }));
                  optRows.push(ui.row({
                    key: "x2ai-sel-opt-" + oi,
                    w: "100%", h: rowH, px: 6, align: "center", justify: "between",
                    radius: 4, fill: ok ? ui.hex("#ffffff18") : undefined, hover: ui.hex("#ffffff14"),
                    role: "button", label: String(o && o.label || ""), cursor: "pointer",
                    onPress: () => {
                      const pick = String(o && o.value !== undefined ? o.value : "");
                      const sid = openSelect.id;
                      openSelect = null;
                      callPanelAction(sid, "change", pick);
                      redraw.Fire();
                    }
                  }, kids));
                }
                children.push(ui.box({
                  key: "x2ai-select-menu",
                  pin: mPin, w: mw, h: mh,
                  fill: ui.hex("#23262c"), border: ui.hex("#ffffff38"), borderWidth: 1,
                  radius: 8, pad: 4, shadow: "floating", clip: true
                }, [
                  ui.col({ key: "x2ai-select-menu-col", w: "100%", gap: 2, align: "stretch" }, optRows)
                ]));
              }
            }
          }
          return ui.box({
            key: "x2ai-overlay-root",
            pin: { left: 0, right: 0, top: 0, bottom: 0 }
          }, children);
        }
      );
    }
  });

  task.spawn(async () => {
    if (begun || disposed) return;
    begun = true;
    try {
      const options = {
        html: PAGE_HTML,
        title: "x2ai avatar",
        width: Math.round(geometry.w),
        height: Math.round(geometry.h)
      };
      try { options.backgroundColor = ui.hex("#00000000"); } catch (e) {}
      let id;
      try {
        id = await Embeds.CreateAsync(options);
      } catch (e) {
        delete options.backgroundColor;
        id = await Embeds.CreateAsync(options);
      }
      if (disposed) {
        try { Embeds.Close(id); } catch (e) {}
        return;
      }
      if (!embedId) {
        embedGen++;
        embedId = id;
        redraw.Fire();
      }
      // The page-side bridge queues window.opencode.postMessage() payloads in
      // window.__opencodeBridge; drain it over EvalAsync so delivery does not
      // depend on the app's own poll running for an unattached surface.
      startDrain(embedGen, id);
    } catch (e) {
      try { console.error("x2ai-avatar embed create failed:", e); } catch (e2) {}
    }
  });

  // Sync native Settings text fields with the hidden legacy panel: send
  // input while typing and change once focus leaves the editor.
  task.spawn(async () => {
    while (!disposed) {
      await task.wait(0.07);
      if (disposed) break;
      if (!panelState) continue;
      for (const id of Array.from(fieldEditors.keys())) {
        const ent = fieldEditors.get(id);
        if (!ent) continue;
        if (!panelFieldIds.has(id)) continue;
        let focused = false;
        let text = "";
        try { focused = !!ent.editor.Focused(); } catch (e) {}
        try { text = String(ent.editor.Text() || ""); } catch (e) {}
        if (focused) {
          ent.wasFocused = true;
          if (text !== ent.sent) {
            ent.sent = text;
            ent.pageValue = text;
            callPanelAction(id, "input", text);
          }
        } else if (ent.wasFocused) {
          ent.wasFocused = false;
          if (text !== ent.sent || text !== ent.pageValue) {
            ent.sent = text;
            ent.pageValue = text;
            callPanelAction(id, "change", text);
          }
        }
      }
    }
  });

  // Session list and side-region changes have no dedicated signal in parts of
  // the API, so poll lightly; state is posted only when it actually changes.
  task.spawn(async () => {
    while (!disposed) {
      await task.wait(0.12);
      if (disposed) break;
      pushState(false);
      pushStorage(false);
    }
  });
});
