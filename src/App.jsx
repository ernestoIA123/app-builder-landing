import React, { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Plus, Trash2, ArrowUp, ArrowDown, Smartphone, Tablet, Monitor, Wand2, FileJson, Upload, RotateCcw } from "lucide-react";

const APP_NAME = "Builder Landing";
const STORAGE_KEY = "builder-landing-webapp-v1";

const BLOCK_TYPES = [
  { label: "Título", value: "title" },
  { label: "Texto normal", value: "text" },
  { label: "Imagen", value: "image" },
  { label: "Botón principal", value: "button" },
  { label: "Cuenta regresiva", value: "countdown" },
  { label: "FAQ", value: "faq" },
  { label: "Botón secundario", value: "button_secondary" },
  { label: "Video incrustado", value: "video_embed" },
  { label: "Carrusel", value: "carousel" },
  { label: "HTML libre", value: "raw_html" },
];

function escapeHtml(input = "") {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function clampInt(value, lo = 0, hi = 1_000_000_000) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return lo;
  return Math.max(lo, Math.min(hi, parsed));
}

function safeUrl(value = "") {
  return String(value || "").trim();
}

function createDefaultBlock(type = "text") {
  switch (type) {
    case "title":
      return { id: crypto.randomUUID(), type, text: "Nuevo título" };
    case "text":
      return { id: crypto.randomUUID(), type, text: "Nuevo texto" };
    case "image":
      return {
        id: crypto.randomUUID(),
        type,
        src: "",
        alt: "",
        href: "",
        mode: "contained",
      };
    case "button":
      return {
        id: crypto.randomUUID(),
        type,
        label: "Nuevo botón",
        href: "",
        pixel: false,
      };
    case "countdown":
      return {
        id: crypto.randomUUID(),
        type,
        label: "Oferta termina en:",
        days: 0,
        hours: 0,
        minutes: 15,
        seconds: 0,
        storage_key: `lb_countdown_${Math.random().toString(36).slice(2, 9)}`,
      };
    case "faq":
      return { id: crypto.randomUUID(), type, question: "Nueva pregunta", answer: "Nueva respuesta" };
    case "button_secondary":
      return { id: crypto.randomUUID(), type, label: "Soporte", href: "" };
    case "video_embed":
      return { id: crypto.randomUUID(), type, code: "" };
    case "carousel":
      return { id: crypto.randomUUID(), type, autoplay: 3, items: [] };
    case "raw_html":
      return { id: crypto.randomUUID(), type, code: "<div>Nuevo HTML</div>" };
    default:
      return { id: crypto.randomUUID(), type: "text", text: "" };
  }
}

function normalizeLoadedBlocks(blocks = []) {
  return blocks.map((block) => ({
    ...createDefaultBlock(block.type || "text"),
    ...block,
    id: block.id || crypto.randomUUID(),
  }));
}

function renderBlockHtml(block) {
  const btype = block?.type || "text";

  if (btype === "title") {
    return `<div class="lb-block lb-block--title"><h2 class="lb-title">${escapeHtml(block.text || "")}</h2></div>`;
  }

  if (btype === "text") {
    return `<div class="lb-block lb-block--text"><p class="lb-text">${escapeHtml(block.text || "").replace(/\n/g, "<br>")}</p></div>`;
  }

  if (btype === "image") {
    const src = escapeHtml(block.src || "");
    const alt = escapeHtml(block.alt || "");
    const href = escapeHtml(safeUrl(block.href));
    const mode = block.mode === "full" ? "full" : "contained";

    if (!src) return "";

    const img = `<img src="${src}" alt="${alt}" loading="lazy">`;
    const inner = href
      ? `<a class="lb-imageLink" href="${href}" target="_blank" rel="noopener">${img}</a>`
      : img;

    return `<div class="lb-block lb-block--image lb-block--image-${mode}"><div class="lb-image">${inner}</div></div>`;
  }

  if (btype === "button") {
    const label = escapeHtml(block.label || "");
    const href = escapeHtml(safeUrl(block.href));
    const pixel = !!block.pixel;

    if (!href) return "";

    if (pixel) {
      return `<div class="lb-block lb-block--button"><a class="lb-btn lb-btn--checkout" href="#" onclick="if(window.fbq){fbq('track','InitiateCheckout');} setTimeout(function(){ window.location.href='${href}'; },300); return false;">${label}</a></div>`;
    }

    return `<div class="lb-block lb-block--button"><a class="lb-btn lb-btn--checkout" data-track-checkout="1" href="${href}" target="_blank" rel="noopener">${label}</a></div>`;
  }

  if (btype === "button_secondary") {
    const label = escapeHtml(block.label || "");
    const href = escapeHtml(safeUrl(block.href));
    if (!href) return "";
    return `<div class="lb-block lb-block--button_secondary"><a class="lb-btn lb-btn--secondary" href="${href}" target="_blank" rel="noopener">${label}</a></div>`;
  }

  if (btype === "faq") {
    const question = escapeHtml(block.question || "");
    const answer = escapeHtml(block.answer || "").replace(/\n/g, "<br>");
    return `<div class="lb-block lb-block--faq"><details class="lb-faq"><summary>${question}</summary><p>${answer}</p></details></div>`;
  }

  if (btype === "countdown") {
    const days = clampInt(block.days, 0, 3650);
    const hours = clampInt(block.hours, 0, 23);
    const minutes = clampInt(block.minutes, 0, 59);
    const seconds = clampInt(block.seconds, 0, 59);
    let totalSeconds = days * 86400 + hours * 3600 + minutes * 60 + seconds;
    if (totalSeconds <= 0) totalSeconds = 15 * 60;
    const label = escapeHtml(block.label || "Oferta termina en:");
    const key = escapeHtml(block.storage_key || "lb_countdown_default");
    return `<div class="lb-block lb-block--countdown"><div class="lb-countdown" data-duration="${totalSeconds}" data-storage-key="${key}"><div class="lb-countdown__label">${label}</div><div class="lb-countdown__time" aria-live="polite"><span class="lb-cd" data-part="d">00</span><span class="lb-cd-sep">:</span><span class="lb-cd" data-part="h">00</span><span class="lb-cd-sep">:</span><span class="lb-cd" data-part="m">00</span><span class="lb-cd-sep">:</span><span class="lb-cd" data-part="s">00</span></div></div></div>`;
  }

  if (btype === "video_embed") {
    const code = String(block.code || "").trim();
    if (!code) return "";
    return `<div class="lb-block lb-block--video_embed"><div class="lb-video">${code}</div></div>`;
  }

  if (btype === "carousel") {
    const items = Array.isArray(block.items) ? block.items : [];
    const autoplay = clampInt(block.autoplay, 0, 999);
    const slides = items
      .filter((item) => item?.src)
      .map(
        (item) => `<div class="lb-car__slide"><img src="${escapeHtml(item.src || "")}" alt="${escapeHtml(item.alt || "")}" loading="lazy"></div>`
      )
      .join("\n");
    if (!slides) return "";
    return `<div class="lb-block lb-block--carousel"><div class="lb-carousel" data-autoplay="${autoplay}"><div class="lb-car__viewport"><div class="lb-car__track">${slides}</div></div><div class="lb-car__controls"><button class="lb-car__btn" type="button" data-dir="-1" aria-label="Anterior">‹</button><div class="lb-car__dots" aria-label="Indicadores"></div><button class="lb-car__btn" type="button" data-dir="1" aria-label="Siguiente">›</button></div></div></div>`;
  }

  if (btype === "raw_html") {
    const code = String(block.code || "").trim();
    if (!code) return "";
    return `<div class="lb-block lb-block--raw_html"><div class="lb-raw">${code}</div></div>`;
  }

  return "";
}

function generateHtml(projectName, blocks, customCss = "") {
  const parts = [];
  let hasCountdown = false;
  let hasCarousel = false;

  for (const block of blocks) {
    const html = renderBlockHtml(block);
    if (html.trim()) parts.push(html);
    if (block.type === "countdown") hasCountdown = true;
    if (block.type === "carousel") hasCarousel = true;
  }

  const blocksHtml = parts.join("\n      ");

  const trackingScript = `<script>
(function () {
  var STORAGE_KEY = "lb_tracking_params_v1";
  var EXPIRATION_MS = 24 * 60 * 60 * 1000;

  var ALLOWED_KEYS = [
    "src", "sck", "fbclid", "gclid",
    "utm_source", "utm_medium", "utm_campaign",
    "utm_content", "utm_term"
  ];

  function nowMs() { return Date.now(); }

  function readCurrentParams() {
    var out = {};
    try {
      var params = new URLSearchParams(window.location.search || "");
      for (var i = 0; i < ALLOWED_KEYS.length; i++) {
        var key = ALLOWED_KEYS[i];
        var value = params.get(key);
        if (value) out[key] = value;
      }
    } catch (e) {}
    return out;
  }

  function clearStoredParams() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
  }

  function readStoredPayload() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;

      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;

      var savedAt = parsed.saved_at;
      var data = parsed.data;

      if (!savedAt || !data || typeof data !== "object") {
        clearStoredParams();
        return null;
      }

      if ((nowMs() - savedAt) > EXPIRATION_MS) {
        clearStoredParams();
        return null;
      }

      return parsed;
    } catch (e) {
      clearStoredParams();
      return null;
    }
  }

  function readStoredParams() {
    var payload = readStoredPayload();
    return payload && payload.data ? payload.data : {};
  }

  function saveParams(data) {
    try {
      var payload = {
        saved_at: nowMs(),
        data: data || {}
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {}
  }

  function mergeObjects(base, extra) {
    var merged = {};
    var k;

    for (k in base) {
      if (Object.prototype.hasOwnProperty.call(base, k) && base[k]) {
        merged[k] = base[k];
      }
    }

    for (k in extra) {
      if (Object.prototype.hasOwnProperty.call(extra, k) && extra[k]) {
        merged[k] = extra[k];
      }
    }

    return merged;
  }

  function getFinalParams() {
    var stored = readStoredParams();
    var current = readCurrentParams();

    if (Object.keys(current).length > 0) {
      var mergedFresh = mergeObjects(stored, current);
      saveParams(mergedFresh);
      return mergedFresh;
    }

    return stored;
  }

  function mergeUrl(url, trackingData) {
    try {
      var u = new URL(url, window.location.origin);

      for (var i = 0; i < ALLOWED_KEYS.length; i++) {
        var key = ALLOWED_KEYS[i];
        var value = trackingData[key];
        if (value && !u.searchParams.has(key)) {
          u.searchParams.set(key, value);
        }
      }

      return u.toString();
    } catch (e) {
      return url;
    }
  }

  function shouldTrack(link) {
    if (!link || !link.href) return false;
    if (link.hasAttribute("data-track-checkout")) return true;
    if (link.classList.contains("lb-btn--checkout")) return true;
    if (link.href.indexOf("pay.hotmart.com") !== -1) return true;
    return false;
  }

  function applyTracking() {
    var trackingData = getFinalParams();
    if (!trackingData || Object.keys(trackingData).length === 0) return;

    var links = document.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      if (!shouldTrack(link)) continue;
      link.href = mergeUrl(link.href, trackingData);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyTracking);
  } else {
    applyTracking();
  }
})();
</script>`;

  const minimalCss = `
    #lb-root { width: 100%; }
    #lb-root .lb-wrap {
      display: flex;
      justify-content: center;
      padding: 24px 14px 40px;
      box-sizing: border-box;
    }
    #lb-root .lb-container {
      width: min(980px, 100%);
      box-sizing: border-box;
      text-align: center;
    }
    #lb-root .lb-image img {
      max-width: 100%;
      height: auto;
      display: block;
      margin: 0 auto;
    }
    #lb-root .lb-imageLink { display: inline-block; }
    #lb-root .lb-btn { display: inline-block; }
    #lb-root .lb-btn--secondary {
      font-size: 0.95em;
      padding: 10px 14px;
      opacity: 0.95;
    }
    #lb-root .lb-faq {
      width: min(860px, 100%);
      margin: 10px auto;
      text-align: left;
    }
    #lb-root .lb-faq summary { cursor: pointer; font-weight: 700; }
    #lb-root .lb-faq p { margin: 8px 0 0; }

    #lb-root .lb-video{
      width: min(920px, 100%);
      margin: 12px auto;
    }
    #lb-root .lb-video iframe,
    #lb-root .lb-video video{
      width: 100%;
      aspect-ratio: 16 / 9;
      height: auto;
      border: 0;
      border-radius: 12px;
      display: block;
    }

    #lb-root .lb-carousel{
      width: min(920px, 100%);
      margin: 14px auto;
    }
    #lb-root .lb-car__viewport{
      overflow: hidden;
      border-radius: 14px;
    }
    #lb-root .lb-car__track{
      display: flex;
      transition: transform .35s ease;
      will-change: transform;
    }
    #lb-root .lb-car__slide{
      min-width: 100%;
    }
    #lb-root .lb-car__slide img{
      width: 100%;
      height: auto;
      display: block;
    }
    #lb-root .lb-car__controls{
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      margin-top: 10px;
    }
    #lb-root .lb-car__btn{
      cursor: pointer;
      padding: 6px 12px;
      border-radius: 10px;
      border: 1px solid rgba(0,0,0,.15);
      background: #fff;
    }
    #lb-root .lb-car__dots{
      display: flex;
      gap: 6px;
    }
    #lb-root .lb-car__dot{
      width: 9px; height: 9px;
      border-radius: 999px;
      border: 1px solid rgba(0,0,0,.25);
      background: transparent;
      cursor: pointer;
    }
    #lb-root .lb-car__dot.is-active{
      background: rgba(0,0,0,.55);
    }

    #lb-root .lb-raw{
      width: min(920px, 100%);
      margin: 12px auto;
      text-align: left;
    }
  `;

  const behaviorScript = hasCountdown || hasCarousel
    ? `<script>
(function(){
  function pad2(n){ return String(n).padStart(2,'0'); }

  function getOrInitEndMs(storageKey, durationSec){
    var now = Date.now();
    var end = null;
    try { end = localStorage.getItem(storageKey); } catch(e) {}
    end = end ? parseInt(end, 10) : NaN;

    if (!isFinite(end) || end <= now){
      end = now + durationSec * 1000;
      try { localStorage.setItem(storageKey, String(end)); } catch(e) {}
    }
    return end;
  }

  function setEndMs(storageKey, endMs){
    try { localStorage.setItem(storageKey, String(endMs)); } catch(e) {}
  }

  function tickCountdown(el){
    var durationSec = parseInt(el.getAttribute('data-duration') || '0', 10);
    if (!isFinite(durationSec) || durationSec <= 0) durationSec = 900;

    var storageKey = el.getAttribute('data-storage-key') || 'lb_countdown_default';
    var endMs = getOrInitEndMs(storageKey, durationSec);

    var now = Date.now();
    var diff = Math.max(0, Math.floor((endMs - now) / 1000));

    if (diff <= 0){
      endMs = now + durationSec * 1000;
      setEndMs(storageKey, endMs);
      diff = durationSec;
    }

    var d = Math.floor(diff / 86400);
    var h = Math.floor((diff % 86400) / 3600);
    var m = Math.floor((diff % 3600) / 60);
    var s = diff % 60;

    var nd = el.querySelector('[data-part="d"]');
    var nh = el.querySelector('[data-part="h"]');
    var nm = el.querySelector('[data-part="m"]');
    var ns = el.querySelector('[data-part="s"]');

    if (nd) nd.textContent = pad2(d);
    if (nh) nh.textContent = pad2(h);
    if (nm) nm.textContent = pad2(m);
    if (ns) ns.textContent = pad2(s);
  }

  function startCountdowns(){
    var els = document.querySelectorAll('#lb-root .lb-countdown');
    if (!els.length) return;

    function loop(){
      for (var i=0;i<els.length;i++){
        tickCountdown(els[i]);
      }
    }
    loop();
    setInterval(loop, 1000);
  }

  function startCarousels(){
    var cars = document.querySelectorAll('#lb-root .lb-carousel');
    if (!cars.length) return;

    for (var c=0; c<cars.length; c++){
      (function(car){
        var track = car.querySelector('.lb-car__track');
        var slides = car.querySelectorAll('.lb-car__slide');
        var dotsWrap = car.querySelector('.lb-car__dots');
        if (!track || !slides.length || !dotsWrap) return;

        var idx = 0;
        var autoplay = parseInt(car.getAttribute('data-autoplay') || '0', 10);
        if (!isFinite(autoplay) || autoplay < 0) autoplay = 0;

        dotsWrap.innerHTML = '';
        for (var i=0;i<slides.length;i++){
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'lb-car__dot' + (i===0 ? ' is-active' : '');
          (function(i2){
            b.addEventListener('click', function(){ go(i2); });
          })(i);
          dotsWrap.appendChild(b);
        }

        function update(){
          track.style.transform = 'translateX(' + (-idx*100) + '%)';
          var dots = dotsWrap.querySelectorAll('.lb-car__dot');
          for (var k=0;k<dots.length;k++){
            if (k===idx) dots[k].classList.add('is-active');
            else dots[k].classList.remove('is-active');
          }
        }

        function go(n){
          idx = (n + slides.length) % slides.length;
          update();
        }

        var btns = car.querySelectorAll('.lb-car__btn');
        for (var j=0;j<btns.length;j++){
          btns[j].addEventListener('click', function(){
            var dir = parseInt(this.getAttribute('data-dir') || '0', 10);
            if (!isFinite(dir) || !dir) return;
            go(idx + dir);
          });
        }

        var startX = 0, dragging = false;
        car.addEventListener('pointerdown', function(e){
          dragging = true; startX = e.clientX;
        });
        car.addEventListener('pointerup', function(e){
          if (!dragging) return;
          dragging = false;
          var dx = e.clientX - startX;
          if (Math.abs(dx) > 40){
            go(idx + (dx < 0 ? 1 : -1));
          }
        });

        var timer = null;
        function startAuto(){
          if (autoplay <= 0) return;
          stopAuto();
          timer = setInterval(function(){ go(idx+1); }, autoplay*1000);
        }
        function stopAuto(){
          if (timer) { clearInterval(timer); timer = null; }
        }

        car.addEventListener('mouseenter', stopAuto);
        car.addEventListener('mouseleave', startAuto);

        update();
        startAuto();
      })(cars[c]);
    }
  }

  function start(){
    startCountdowns();
    startCarousels();
  }

  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
</script>`
    : "";

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(projectName || "Landing")}</title>
  ${trackingScript}
  <style>${minimalCss}\n${customCss || ""}</style>
</head>
<body>
  <div id="lb-root" class="lb-root" data-align="center">
    <section class="lb-wrap">
      <div class="lb-container">
      ${blocksHtml}
      </div>
    </section>
  </div>
  ${behaviorScript}
</body>
</html>`;
}

function getTypeColors(type) {
  if (type === "image") return "border-red-300 bg-red-50";
  if (type === "button" || type === "button_secondary") return "border-amber-300 bg-amber-50";
  if (type === "title") return "border-blue-300 bg-blue-50";
  if (type === "text") return "border-violet-300 bg-violet-50";
  if (type === "raw_html") return "border-emerald-300 bg-emerald-50";
  return "border-slate-200 bg-white";
}

function defaultProject() {
  return {
    project_name: "Landing",
    blocks: [
      { ...createDefaultBlock("title"), text: "Título principal" },
      { ...createDefaultBlock("text"), text: "Texto normal de ejemplo." },
      { ...createDefaultBlock("button"), label: "Quiero comprar", href: "https://tuenlace.com" },
    ],
  };
}

function Field({ label, children, hint }) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}

function Input(props) {
  return <input {...props} className={`w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 ${props.className || ""}`} />;
}

function TextArea(props) {
  return <textarea {...props} className={`w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 ${props.className || ""}`} />;
}

function Select(props) {
  return <select {...props} className={`w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 ${props.className || ""}`} />;
}

function BlockEditor({ block, index, onChange, onDelete, onMoveUp, onMoveDown, onDuplicate }) {
  const update = (patch) => onChange({ ...block, ...patch });

  const renderFields = () => {
    switch (block.type) {
      case "title":
      case "text":
        return (
          <Field label="Texto">
            <TextArea
              rows={block.type === "title" ? 3 : 5}
              value={block.text || ""}
              onChange={(e) => update({ text: e.target.value })}
            />
          </Field>
        );

      case "image":
        return (
          <div className="grid gap-4">
            <Field label="URL de imagen (src)">
              <Input value={block.src || ""} onChange={(e) => update({ src: e.target.value })} />
            </Field>
            <Field label="Descripción de imagen">
              <Input value={block.alt || ""} onChange={(e) => update({ alt: e.target.value })} />
            </Field>
            <Field label="Enlace al hacer clic (opcional)">
              <Input value={block.href || ""} onChange={(e) => update({ href: e.target.value })} />
            </Field>
            <Field label="Modo de imagen">
              <Select value={block.mode || "contained"} onChange={(e) => update({ mode: e.target.value })}>
                <option value="contained">Normal</option>
                <option value="full">Ancho completo (A 1920 x L 800) min (16:9)</option>
              </Select>
            </Field>
          </div>
        );

      case "button":
        return (
          <div className="grid gap-4">
            <Field label="Texto del botón">
              <Input value={block.label || ""} onChange={(e) => update({ label: e.target.value })} />
            </Field>
            <Field label="Enlace (href)">
              <Input value={block.href || ""} onChange={(e) => update({ href: e.target.value })} />
            </Field>
            <Field label="Activar evento Meta Pixel">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={block.pixel || false}
                  onChange={(e) => update({ pixel: e.target.checked })}
                />
                <span>Disparar InitiateCheckout</span>
              </label>
            </Field>
          </div>
        );

      case "button_secondary":
        return (
          <div className="grid gap-4">
            <Field label="Texto del botón">
              <Input value={block.label || ""} onChange={(e) => update({ label: e.target.value })} />
            </Field>
            <Field label="Enlace (href)">
              <Input value={block.href || ""} onChange={(e) => update({ href: e.target.value })} />
            </Field>
          </div>
        );

      case "faq":
        return (
          <div className="grid gap-4">
            <Field label="Pregunta">
              <Input value={block.question || ""} onChange={(e) => update({ question: e.target.value })} />
            </Field>
            <Field label="Respuesta">
              <TextArea rows={5} value={block.answer || ""} onChange={(e) => update({ answer: e.target.value })} />
            </Field>
          </div>
        );

      case "countdown":
        return (
          <div className="grid gap-4">
            <Field label="Etiqueta">
              <Input value={block.label || ""} onChange={(e) => update({ label: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <Field label="Días"><Input type="number" value={block.days ?? 0} onChange={(e) => update({ days: e.target.value })} /></Field>
              <Field label="Horas"><Input type="number" value={block.hours ?? 0} onChange={(e) => update({ hours: e.target.value })} /></Field>
              <Field label="Min"><Input type="number" value={block.minutes ?? 15} onChange={(e) => update({ minutes: e.target.value })} /></Field>
              <Field label="Seg"><Input type="number" value={block.seconds ?? 0} onChange={(e) => update({ seconds: e.target.value })} /></Field>
            </div>
            <Field label="Clave persistente">
              <Input value={block.storage_key || ""} onChange={(e) => update({ storage_key: e.target.value })} />
            </Field>
          </div>
        );

      case "video_embed":
        return (
          <Field label="Código iframe / embed">
            <TextArea rows={7} value={block.code || ""} onChange={(e) => update({ code: e.target.value })} />
          </Field>
        );

      case "carousel": {
        const urls = Array.isArray(block.items) ? block.items.map((x) => x.src || "").join("\n") : "";
        const alts = Array.isArray(block.items) ? block.items.map((x) => x.alt || "").join("\n") : "";
        return (
          <div className="grid gap-4">
            <Field label="URLs de imágenes" hint="Una por línea.">
              <TextArea
                rows={6}
                value={urls}
                onChange={(e) => {
                  const newUrls = e.target.value.split("\n");
                  const prev = Array.isArray(block.items) ? block.items : [];
                  const items = newUrls
                    .filter((line) => line.trim())
                    .map((src, i) => ({ src: src.trim(), alt: prev[i]?.alt || "" }));
                  update({ items });
                }}
              />
            </Field>
            <Field label="ALT de cada imagen" hint="Una por línea, en el mismo orden.">
              <TextArea
                rows={4}
                value={alts}
                onChange={(e) => {
                  const altLines = e.target.value.split("\n");
                  const prev = Array.isArray(block.items) ? block.items : [];
                  const items = prev.map((item, i) => ({ ...item, alt: altLines[i] || "" }));
                  update({ items });
                }}
              />
            </Field>
            <Field label="Autoplay (segundos, 0 = no)">
              <Input type="number" value={block.autoplay ?? 3} onChange={(e) => update({ autoplay: e.target.value })} />
            </Field>
          </div>
        );
      }

      case "raw_html":
        return (
          <Field label="HTML libre">
            <TextArea rows={8} value={block.code || ""} onChange={(e) => update({ code: e.target.value })} />
          </Field>
        );

      default:
        return null;
    }
  };

  return (
    <div className={`rounded-[28px] border-2 p-5 shadow-sm ${getTypeColors(block.type)}`}>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-white/80 px-3 py-2 text-sm font-bold text-slate-700 shadow-sm">Bloque #{index + 1}</div>
          <div className="min-w-[220px]">
            <Select value={block.type} onChange={(e) => onChange({ ...createDefaultBlock(e.target.value), id: block.id })}>
              {BLOCK_TYPES.map((type) => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button onClick={onDuplicate} className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700">Duplicar</button>
          <button onClick={onMoveUp} className="rounded-2xl border border-slate-200 bg-white p-2 text-slate-700"><ArrowUp size={16} /></button>
          <button onClick={onMoveDown} className="rounded-2xl border border-slate-200 bg-white p-2 text-slate-700"><ArrowDown size={16} /></button>
          <button onClick={onDelete} className="rounded-2xl border border-red-200 bg-white p-2 text-red-600"><Trash2 size={16} /></button>
        </div>
      </div>
      {renderFields()}
    </div>
  );
}

export default function BuilderLandingApp() {
  const loaded = useMemo(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultProject();
      const parsed = JSON.parse(raw);
      return {
        project_name: parsed.project_name || "Landing",
        blocks: normalizeLoadedBlocks(parsed.blocks || []),
        custom_css: parsed.custom_css || "",
      };
    } catch {
      return defaultProject();
    }
  }, []);

  const [projectName, setProjectName] = useState(loaded.project_name || "Landing");
  const [customCss, setCustomCss] = useState(loaded.custom_css || "");
  const [blocks, setBlocks] = useState(normalizeLoadedBlocks(loaded.blocks || []));
  const [htmlOutput, setHtmlOutput] = useState("");
  const [draftCss, setDraftCss] = useState("");
  const [showCssModal, setShowCssModal] = useState(false);
  const fileInputRef = useRef(null);
  const debounceRef = useRef(null);
  const iframeRef = useRef(null);
  const previewScrollRef = useRef(0);

  useEffect(() => {
    const payload = { project_name: projectName || "Landing", blocks, custom_css: customCss };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [projectName, blocks, customCss]);

  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);

    debounceRef.current = window.setTimeout(() => {
      const win = iframeRef.current?.contentWindow;
      previewScrollRef.current = win?.scrollY || 0;
      setHtmlOutput(generateHtml(projectName || "Landing", blocks, customCss));
    }, 180);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [projectName, blocks, customCss]);

  const addBlock = (type = "text") => {
    setBlocks((prev) => [...prev, createDefaultBlock(type)]);
  };

  const updateBlock = (id, nextBlock) => {
    setBlocks((prev) => prev.map((block) => (block.id === id ? nextBlock : block)));
  };

  const deleteBlock = (id) => {
    setBlocks((prev) => (prev.length > 1 ? prev.filter((block) => block.id !== id) : prev));
  };

  const moveBlock = (index, direction) => {
    setBlocks((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const clone = [...prev];
      [clone[index], clone[target]] = [clone[target], clone[index]];
      return clone;
    });
  };

  const duplicateBlock = (index) => {
    setBlocks((prev) => {
      const clone = [...prev];
      const block = clone[index];
      clone.splice(index + 1, 0, { ...structuredClone(block), id: crypto.randomUUID() });
      return clone;
    });
  };

  const copyHtml = async () => {
    const finalHtml = generateHtml(projectName || "Landing", blocks, "");
    try {
      await navigator.clipboard.writeText(finalHtml);
      alert("HTML copiado al portapapeles.");
    } catch {
      alert("No se pudo copiar automáticamente.");
    }
  };

  const exportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ project_name: projectName, blocks, custom_css: customCss }, null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(projectName || "builder-landing").toLowerCase().replace(/\s+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        setProjectName(parsed.project_name || "Landing");
        setBlocks(normalizeLoadedBlocks(parsed.blocks || []));
        setCustomCss(parsed.custom_css || "");
      } catch {
        alert("Ese JSON no es válido.");
      }
    };
    reader.readAsText(file, "utf-8");
    event.target.value = "";
  };

  const resetProject = () => {
    const next = defaultProject();
    setProjectName(next.project_name);
    setBlocks(normalizeLoadedBlocks(next.blocks));
    setCustomCss("");
    setDraftCss("");
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#fff7ed,_#ffffff_42%,_#f8fafc_100%)] text-slate-900">
      <div className="mx-auto max-w-[1380px] px-4 py-4 sm:px-5 lg:px-6">
        <div className="mb-6 overflow-hidden rounded-[32px] border border-white/60 bg-white/80 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur">
          <div className="grid gap-6 p-6 lg:grid-cols-[1.35fr_0.65fr] lg:p-8">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700">
                <Wand2 size={16} /> {APP_NAME}
              </div>

              <h1 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
                Constructor de landing a código disponible para:
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base"></p>

              <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2">
                  <Smartphone size={16} /> Móvil
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2">
                  <Tablet size={16} /> Tablet
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2">
                  <Monitor size={16} /> PC
                </span>
              </div>
            </div>

            <div className="rounded-[28px] border border-slate-200 bg-slate-50 p-5">
              <Field label="Nombre del proyecto">
                <Input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Landing"
                />
              </Field>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  onClick={() => addBlock("text")}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-sm"
                >
                  <Plus size={16} /> Añadir bloque
                </button>

                <button
                  onClick={copyHtml}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700"
                >
                  <Copy size={16} /> Copiar HTML
                </button>

                <button
                  onClick={exportJson}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700"
                >
                  <FileJson size={16} /> Guardar JSON
                </button>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700"
                >
                  <Upload size={16} /> Abrir JSON
                </button>
              </div>

              <button
                onClick={resetProject}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-white px-4 py-3 text-sm font-bold text-red-600"
              >
                <RotateCcw size={16} /> Reiniciar proyecto
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={importJson}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-5 items-start lg:grid-cols-[minmax(460px,0.95fr)_minmax(340px,0.75fr)]">
          <section className="h-fit lg:order-1 lg:sticky lg:top-4 self-start">
            <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_18px_40px_rgba(15,23,42,0.06)]">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-lg font-black text-slate-900">HTML generado automáticamente</h2>

                <p className="mt-1 text-sm text-slate-500">
                  Cada cambio actualiza el código solo. Ya no necesitas presionar “Generar HTML”.
                </p>

                <button
                  onClick={() => {
                    setDraftCss(customCss);
                    setShowCssModal(true);
                  }}
                  className="mt-3 inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-yellow-400 to-yellow-500 px-4 py-2 text-sm font-bold text-black shadow-md hover:scale-105 transition"
                >
                  CSS
                </button>
              </div>

              <div className="overflow-auto bg-slate-950 p-2">
                <iframe
                  ref={iframeRef}
                  className="w-full h-[82vh] max-w-[620px] rounded-[20px] bg-white"
                  srcDoc={htmlOutput}
                  onLoad={() => {
                    const win = iframeRef.current?.contentWindow;
                    if (!win) return;

                    window.requestAnimationFrame(() => {
                      win.scrollTo({
                        top: previewScrollRef.current || 0,
                        behavior: "auto",
                      });
                    });
                  }}
                />
              </div>
            </div>
          </section>

          <section className="space-y-4 lg:order-2 min-w-0">
            <div className="space-y-4 max-w-[430px]">
              {blocks.map((block, index) => (
                <div key={block.id} className="w-full min-w-0">
                  <BlockEditor
                    block={block}
                    index={index}
                    onChange={(nextBlock) => updateBlock(block.id, nextBlock)}
                    onDelete={() => deleteBlock(block.id)}
                    onMoveUp={() => moveBlock(index, -1)}
                    onMoveDown={() => moveBlock(index, 1)}
                    onDuplicate={() => duplicateBlock(index)}
                  />
                </div>
              ))}
            </div>
          </section>
        </div>

        {showCssModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="w-full max-w-2xl rounded-[28px] bg-white p-6 shadow-xl">
              <h3 className="text-xl font-black text-slate-900">CSS personalizado</h3>

              <p className="mt-1 text-sm text-slate-500">
                Pega aquí tu CSS y luego presiona aplicar.
              </p>

              <textarea
                value={draftCss}
                onChange={(e) => setDraftCss(e.target.value)}
                className="mt-4 w-full h-[200px] rounded-2xl border border-slate-200 p-4 text-sm"
              />

              <div className="mt-4 flex justify-end gap-2">
                <button
                  onClick={() => setShowCssModal(false)}
                  className="rounded-xl border px-4 py-2"
                >
                  Cancelar
                </button>

                <button
                  onClick={() => {
                    setCustomCss(draftCss);
                    setShowCssModal(false);
                  }}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-white"
                >
                  Aplicar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
