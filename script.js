const DEFAULTS = {
  label: "build",
  message: "passing",
  alt: "build: passing",
  style: "flat",
  labelColor: "#30343f",
  messageColor: "#2ea44f",
  textColor: "#ffffff",
  showIcon: true,
  iconSlug: "github",
  iconColor: "#ffffff",
  customIcon: "",
  padding: 12,
  fontSize: 12,
  radius: 4,
  singleColor: false,
  linkEnabled: false,
  linkUrl: "",
  borderEnabled: false,
  borderColor: "#ffffff",
  borderWidth: 1,
  borderOpacity: 1
};

const LANGUAGE_BADGES = [
  ["HTML", "html5", "#e34f26", "#ffffff"],
  ["CSS", "css", "#663399", "#ffffff"],
  ["JavaScript", "javascript", "#f7df1e", "#111111"],
  ["TypeScript", "typescript", "#3178c6", "#ffffff"],
  ["Python", "python", "#3776ab", "#ffffff"],
  ["Markdown", "markdown", "#000000", "#ffffff"],
  ["JSON", "json", "#5e5c5c", "#ffffff"],
  ["Java", "openjdk", "#e76f00", "#ffffff"],
  ["C", "c", "#64798f", "#ffffff"],
  ["C++", "cplusplus", "#00599c", "#ffffff"],
  ["C#", "csharp", "#512bd4", "#ffffff"],
  ["Go", "go", "#007d9c", "#ffffff"],
  ["Rust", "rust", "#000000", "#ffffff"],
  ["Ruby", "ruby", "#cc342d", "#ffffff"],
  ["PHP", "php", "#777bb4", "#ffffff"],
  ["Swift", "swift", "#f05138", "#ffffff"],
  ["Kotlin", "kotlin", "#7f52ff", "#ffffff"],
  ["Dart", "dart", "#0175c2", "#ffffff"],
  ["Scala", "scala", "#dc322f", "#ffffff"],
  ["R", "r", "#276dc3", "#ffffff"],
  ["Lua", "lua", "#2c2d72", "#ffffff"],
  ["Perl", "perl", "#39457e", "#ffffff"],
  ["Elixir", "elixir", "#4b275f", "#ffffff"],
  ["Haskell", "haskell", "#5d4f85", "#ffffff"],
  ["Clojure", "clojure", "#5881d8", "#ffffff"],
  ["Zig", "zig", "#c97800", "#ffffff"],
  ["Bash", "gnubash", "#4eaa25", "#ffffff"],
  ["PowerShell", "powershell", "#5391fe", "#ffffff"]
].map(([name, slug, color, textColor]) => ({ name, slug, color, textColor }));

const ICONS = [
  ...LANGUAGE_BADGES,
  { name: "GitHub", slug: "github", color: "#181717", textColor: "#ffffff" },
  { name: "Git", slug: "git", color: "#f05032", textColor: "#ffffff" },
  { name: "npm", slug: "npm", color: "#cb3837", textColor: "#ffffff" },
  { name: "Node.js", slug: "nodedotjs", color: "#5fa04e", textColor: "#ffffff" },
  { name: "React", slug: "react", color: "#61dafb", textColor: "#111111" },
  { name: "Vue", slug: "vuedotjs", color: "#4fc08d", textColor: "#111111" },
  { name: "Svelte", slug: "svelte", color: "#ff3e00", textColor: "#ffffff" },
  { name: "Docker", slug: "docker", color: "#2496ed", textColor: "#ffffff" },
  { name: "Netlify", slug: "netlify", color: "#00c7b7", textColor: "#111111" },
  { name: "Vercel", slug: "vercel", color: "#000000", textColor: "#ffffff" }
];

const state = { ...DEFAULTS };
const controls = {};
const iconCache = new Map();
const languageSvgs = new Map();
let currentSvg = "";

const ids = [
  "label",
  "message",
  "alt",
  "labelColor",
  "messageColor",
  "textColor",
  "showIcon",
  "iconSlug",
  "iconColor",
  "customIcon",
  "padding",
  "fontSize",
  "radius",
  "singleColor",
  "linkEnabled",
  "linkUrl",
  "borderEnabled",
  "borderColor",
  "borderWidth",
  "borderOpacity"
];

function init() {
  ids.forEach((id) => {
    controls[id] = document.getElementById(id);
  });

  applyStoredTheme();
  readParams();
  syncControls();
  bindEvents();
  renderIconSearch();
  renderLanguageGrid();
  update();
}

function bindEvents() {
  ids.forEach((id) => {
    const event = controls[id].type === "checkbox" ? "change" : "input";
    controls[id].addEventListener(event, () => {
      state[id] = readControl(controls[id]);
      if (id === "iconSlug") state.customIcon = "";
      update();
      renderIconSearch();
    });
  });

  document.querySelectorAll('input[name="style"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      state.style = radio.value;
      update();
    });
  });

  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", () => copyInput(button.dataset.copy));
  });

  document.getElementById("copySvg").addEventListener("click", async () => {
    await copyText(currentSvg || renderBadge(state).svg);
    toast("SVG copied");
  });

  document.getElementById("downloadButton").addEventListener("click", () => downloadSvg(currentSvg, state));
  document.getElementById("downloadTop").addEventListener("click", () => downloadSvg(currentSvg, state));
  document.getElementById("copyUrlTop").addEventListener("click", async () => {
    await copyText(document.getElementById("badgeUrl").value);
    toast("URL copied");
  });
  document.getElementById("themeToggle").addEventListener("click", toggleTheme);
  document.getElementById("languageSearch").addEventListener("input", renderLanguageGrid);
  document.getElementById("iconSearch").addEventListener("input", renderIconSearch);
  document.getElementById("pasteIconUrl").addEventListener("click", pasteIconUrl);
  document.getElementById("clearIconUrl").addEventListener("click", () => {
    state.customIcon = "";
    controls.customIcon.value = "";
    update();
  });
  document.getElementById("resetButton").addEventListener("click", () => {
    Object.assign(state, DEFAULTS);
    syncControls();
    update();
    renderIconSearch();
    toast("Reset complete");
  });
}

function applyStoredTheme() {
  const saved = localStorage.getItem("badgeforge-theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(saved || (prefersDark ? "dark" : "light"));
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(next);
  localStorage.setItem("badgeforge-theme", next);
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.getElementById("themeToggle").querySelector("span").textContent = theme === "dark" ? "Light" : "Dark";
}

function readControl(control) {
  if (control.type === "checkbox") return control.checked;
  if (control.type === "range") return Number(control.value);
  return control.value;
}

function syncControls() {
  ids.forEach((id) => {
    const control = controls[id];
    if (control.type === "checkbox") {
      control.checked = Boolean(state[id]);
    } else {
      control.value = state[id];
    }
  });
  const style = document.querySelector(`input[name="style"][value="${cssEscape(state.style)}"]`);
  if (style) style.checked = true;
}

function readParams() {
  const params = new URLSearchParams(window.location.search);
  Object.keys(DEFAULTS).forEach((key) => {
    if (!params.has(key)) return;
    const value = params.get(key);
    if (typeof DEFAULTS[key] === "boolean") {
      state[key] = value === "1" || value === "true";
    } else if (typeof DEFAULTS[key] === "number") {
      state[key] = Number(value) || DEFAULTS[key];
    } else {
      state[key] = value ?? DEFAULTS[key];
    }
  });
}

async function update() {
  const { svg } = renderBadge(state);
  currentSvg = svg;
  document.getElementById("badgeFrame").innerHTML = svg;

  setOutputs(svg);
  const query = new URLSearchParams(paramsFromState()).toString();
  history.replaceState(null, "", query ? `?${query}` : window.location.pathname);

  currentSvg = await hydrateRenderedIcon("#badgeFrame", state);
  setOutputs(currentSvg);
}

function setOutputs(svg) {
  const dataUri = makeDataUri(svg);
  const badgeUrl = makeBadgeUrl(state);
  document.getElementById("pageUrl").value = makePageUrl(state);
  document.getElementById("badgeUrl").value = badgeUrl;
  document.getElementById("dataUri").value = dataUri;
  document.getElementById("markdownCode").value = `![${state.alt || state.label || state.message}](${badgeUrl})`;
  document.getElementById("htmlCode").value = `<img alt="${escapeHtml(state.alt || state.label || state.message)}" src="${badgeUrl}">`;
}

function paramsFromState(config = state) {
  const params = {};
  Object.keys(DEFAULTS).forEach((key) => {
    if (String(config[key]) !== String(DEFAULTS[key])) {
      params[key] = config[key];
    }
  });
  return params;
}

function makePageUrl(config) {
  const url = new URL(window.location.href);
  url.search = new URLSearchParams(paramsFromState(config)).toString();
  return url.toString();
}

function makeBadgeUrl(config) {
  const url = new URL(window.location.href);
  url.pathname = `${url.pathname.replace(/\/[^/]*$/, "/")}badges/${encodeConfig(config)}`;
  url.search = "";
  url.hash = "";
  return url.toString();
}

function languageConfig(language) {
  return {
    ...DEFAULTS,
    label: "",
    message: language.name,
    alt: `${language.name} language badge`,
    style: "for-the-badge",
    labelColor: language.color,
    messageColor: language.color,
    textColor: language.textColor,
    showIcon: true,
    iconSlug: language.slug,
    iconColor: language.textColor,
    padding: 13,
    fontSize: 12,
    radius: 6,
    singleColor: true,
    borderEnabled: false,
    linkEnabled: false
  };
}

function renderLanguageGrid() {
  const grid = document.getElementById("languageGrid");
  const query = document.getElementById("languageSearch").value.trim().toLowerCase();
  const matches = LANGUAGE_BADGES.filter((language) => {
    return language.name.toLowerCase().includes(query) || language.slug.includes(query);
  });

  grid.innerHTML = matches.map((language) => {
    const config = languageConfig(language);
    const { svg } = renderBadge(config);
    languageSvgs.set(language.slug, svg);
    return `<article class="language-card" data-language="${escapeHtml(language.slug)}">
      <div class="language-preview">${svg}</div>
      <div class="language-meta">
        <strong>${escapeHtml(language.name)}</strong>
        <button class="ghost-button" type="button" data-load-language="${escapeHtml(language.slug)}">Edit</button>
      </div>
      <div class="language-actions">
        <button type="button" data-language-copy-url="${escapeHtml(language.slug)}">URL</button>
        <button type="button" data-language-copy-svg="${escapeHtml(language.slug)}">SVG</button>
        <button type="button" data-language-copy-md="${escapeHtml(language.slug)}">MD</button>
        <button type="button" data-language-download="${escapeHtml(language.slug)}">Save</button>
      </div>
    </article>`;
  }).join("");

  hydrateLanguageIcons(matches);
}

async function hydrateLanguageIcons(languages) {
  await Promise.all(languages.map(async (language) => {
    const card = document.querySelector(`[data-language="${cssEscape(language.slug)}"]`);
    if (!card) return;
    const config = languageConfig(language);
    const svg = await hydrateRenderedIcon(`[data-language="${cssEscape(language.slug)}"] .language-preview`, config);
    languageSvgs.set(language.slug, svg);
  }));
}

document.addEventListener("click", async (event) => {
  const target = event.target.closest("button");
  if (!target) return;

  const slug = target.dataset.loadLanguage || target.dataset.languageCopyUrl || target.dataset.languageCopySvg || target.dataset.languageCopyMd || target.dataset.languageDownload;
  if (!slug) return;
  const language = LANGUAGE_BADGES.find((item) => item.slug === slug);
  if (!language) return;
  const config = languageConfig(language);
  const svg = languageSvgs.get(slug) || renderBadge(config).svg;

  if (target.dataset.loadLanguage) {
    Object.assign(state, config);
    syncControls();
    update();
    renderIconSearch();
    window.scrollTo({ top: 0, behavior: "smooth" });
    toast(`${language.name} loaded`);
  } else if (target.dataset.languageCopyUrl) {
    await copyText(makeBadgeUrl(config));
    toast("URL copied");
  } else if (target.dataset.languageCopySvg) {
    await copyText(svg);
    toast("SVG copied");
  } else if (target.dataset.languageCopyMd) {
    await copyText(`![${config.alt}](${makeBadgeUrl(config)})`);
    toast("Markdown copied");
  } else if (target.dataset.languageDownload) {
    downloadSvg(svg, config);
  }
});

function renderIconSearch() {
  const list = document.getElementById("iconResults");
  const query = document.getElementById("iconSearch").value.trim().toLowerCase();
  const matches = ICONS.filter((icon) => {
    return !query || icon.name.toLowerCase().includes(query) || icon.slug.includes(query);
  }).slice(0, 14);

  list.innerHTML = matches.map((icon) => {
    const active = icon.slug === state.iconSlug && !state.customIcon ? " active" : "";
    return `<button class="icon-chip${active}" type="button" data-icon-choice="${escapeHtml(icon.slug)}" data-icon-color="${escapeHtml(icon.textColor)}" data-badge-color="${escapeHtml(icon.color)}">${escapeHtml(icon.name)}</button>`;
  }).join("");

  list.querySelectorAll("[data-icon-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      state.iconSlug = button.dataset.iconChoice;
      state.iconColor = button.dataset.iconColor;
      state.messageColor = button.dataset.badgeColor;
      state.customIcon = "";
      syncControls();
      update();
      renderIconSearch();
    });
  });
}

async function pasteIconUrl() {
  try {
    const text = await navigator.clipboard.readText();
    if (!text) {
      toast("Clipboard is empty");
      return;
    }
    state.customIcon = text.trim();
    controls.customIcon.value = state.customIcon;
    update();
    toast("Icon URL pasted");
  } catch {
    controls.customIcon.focus();
    toast("Paste into the field");
  }
}

function renderBadge(config) {
  const fontSize = Number(config.fontSize);
  const height = config.style === "for-the-badge" ? 28 : config.style === "plastic" ? 22 : 20;
  const textY = Math.round(height / 2 + fontSize / 2 - 2);
  const iconSize = Math.max(11, Math.min(18, height - 6));
  const singleColor = Boolean(config.singleColor);
  const pad = Math.max(Number(config.padding), 7);
  const iconGap = singleColor ? Math.max(5, Math.round(fontSize * 0.48)) : 5;
  const hasIcon = config.showIcon && (config.iconSlug.trim() || config.customIcon.trim());
  const iconSpace = hasIcon ? iconSize + iconGap : 0;
  const labelText = singleColor ? "" : cleanText(config.label);
  const messageText = cleanText(config.message);
  const messageTextWidth = measure(messageText, fontSize, singleColor);
  const contentWidth = messageTextWidth + (singleColor ? iconSpace : 0);
  const labelWidth = singleColor ? 0 : Math.ceil(measure(labelText, fontSize, true) + pad * 2 + iconSpace);
  const messageWidth = Math.ceil(messageTextWidth + pad * 2 + (singleColor ? iconSpace : 0));
  const width = singleColor ? messageWidth : labelWidth + messageWidth;
  const radius = config.style === "flat-square" ? 0 : Math.min(Number(config.radius), height / 2);
  const id = `badge-${hash(JSON.stringify(config))}`;
  const gradient = config.style === "plastic"
    ? `<linearGradient id="${id}-shine" x2="0" y2="100%"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".1" stop-color="#fff" stop-opacity=".16"/><stop offset=".9" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>`
    : "";
  const big = config.style === "for-the-badge" ? ' font-family="Arial, Helvetica, sans-serif" font-weight="800" letter-spacing="0"' : ' font-family="Verdana, Geneva, DejaVu Sans, sans-serif"';
  const centeredStart = singleColor ? Math.max(pad, (width - contentWidth) / 2) : pad;
  const iconX = singleColor ? centeredStart : pad;
  const textAnchor = singleColor && !hasIcon ? ' text-anchor="middle"' : "";
  const singleTextLength = singleColor ? ` textLength="${round(messageTextWidth)}" lengthAdjust="spacingAndGlyphs"` : "";
  const icon = hasIcon ? renderIconPlaceholder(config, iconX, height, iconSize) : "";
  const labelX = pad + iconSpace;
  const messageX = singleColor
    ? (hasIcon ? centeredStart + iconSpace : width / 2)
    : labelWidth + pad;
  const textNodes = singleColor
    ? `<text x="${round(messageX)}" y="${textY}" font-weight="800"${textAnchor}${singleTextLength}>${escapeHtml(messageText)}</text>`
    : `<text x="${labelX}" y="${textY}" font-weight="700">${escapeHtml(labelText)}</text>
    <text x="${messageX}" y="${textY}" font-weight="400">${escapeHtml(messageText)}</text>`;
  const backgroundNodes = singleColor
    ? `<rect width="${width}" height="${height}" fill="${escapeHtml(config.messageColor)}"/>`
    : `<rect width="${labelWidth}" height="${height}" fill="${escapeHtml(config.labelColor)}"/>
    <rect x="${labelWidth}" width="${messageWidth}" height="${height}" fill="${escapeHtml(config.messageColor)}"/>`;
  const borderWidth = config.borderEnabled ? Math.max(1, Number(config.borderWidth) || 1) : 0;
  const borderInset = borderWidth / 2;
  const borderNode = borderWidth
    ? `<rect x="${borderInset}" y="${borderInset}" width="${Math.max(0, width - borderWidth)}" height="${Math.max(0, height - borderWidth)}" rx="${Math.max(0, radius - borderInset)}" fill="none" stroke="${escapeHtml(config.borderColor)}" stroke-width="${borderWidth}" stroke-opacity="${Number(config.borderOpacity) || 1}" pointer-events="none"/>`
    : "";

  const fallbackAlt = singleColor ? messageText : `${labelText}: ${messageText}`;
  const badgeContent = `<title>${escapeHtml(config.alt || fallbackAlt)}</title>
  <defs>${gradient}</defs>
  <clipPath id="${id}-clip"><rect width="${width}" height="${height}" rx="${radius}" fill="#fff"/></clipPath>
  <g class="badge-surface"${config.linkEnabled && cleanUrl(config.linkUrl) ? ` cursor="pointer"` : ""}>
    <g clip-path="url(#${id}-clip)">
      ${backgroundNodes}
      ${config.style === "plastic" ? `<rect width="${width}" height="${height}" fill="url(#${id}-shine)"/>` : ""}
    </g>
    ${icon}
    <g fill="${escapeHtml(config.textColor)}" text-rendering="geometricPrecision"${big} font-size="${fontSize}">
      ${textNodes}
    </g>
    ${borderNode}
  </g>`;
  const linkedContent = config.linkEnabled && cleanUrl(config.linkUrl)
    ? `<a href="${escapeHtml(cleanUrl(config.linkUrl))}" target="_blank" rel="noopener noreferrer">${badgeContent}</a>`
    : badgeContent;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(config.alt || fallbackAlt)}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  ${linkedContent}
</svg>`;
  return { svg, width, height };
}

function renderIconPlaceholder(config, pad, height, iconSize) {
  const x = pad;
  const y = Math.round((height - iconSize) / 2);
  return `<g class="badge-icon" data-icon-x="${x}" data-icon-y="${y}" data-icon-size="${iconSize}"><rect x="${x}" y="${y}" width="${iconSize}" height="${iconSize}" rx="2" fill="${escapeHtml(config.iconColor)}" opacity=".9"/></g>`;
}

async function hydrateRenderedIcon(rootSelector, config) {
  const root = document.querySelector(rootSelector);
  if (!root || !config.showIcon) return root ? root.innerHTML : "";
  const holder = root.querySelector(".badge-icon");
  if (!holder) return root.innerHTML;
  const icon = await getIconMarkup(config);
  if (!icon) return root.innerHTML;

  const x = Number(holder.dataset.iconX);
  const y = Number(holder.dataset.iconY);
  const size = Number(holder.dataset.iconSize);
  if (icon.startsWith("<image")) {
    holder.innerHTML = icon
      .replace('width="24"', `x="${x}" width="${size}"`)
      .replace('height="24"', `y="${y}" height="${size}"`);
  } else {
    holder.innerHTML = icon
      .replace("<svg", `<svg x="${x}" y="${y}" width="${size}" height="${size}"`)
      .replace(/<svg([^>]*)>/, `<svg$1 fill="${escapeHtml(config.iconColor)}">`);
  }
  return root.innerHTML;
}

async function getIconMarkup(config) {
  const custom = config.customIcon.trim();
  if (custom) {
    return `<image href="${escapeHtml(custom)}" width="24" height="24" preserveAspectRatio="xMidYMid meet"/>`;
  }

  const slug = config.iconSlug.trim().toLowerCase();
  if (!slug) return "";
  const cacheKey = `${slug}:${config.iconColor}`;
  if (iconCache.has(cacheKey)) return iconCache.get(cacheKey);

  try {
    const response = await fetch(`https://cdn.simpleicons.org/${encodeURIComponent(slug)}/${stripHash(config.iconColor)}`);
    if (!response.ok) throw new Error("Icon unavailable");
    const text = await response.text();
    const markup = text
      .replace(/<\?xml[^>]*>/g, "")
      .replace(/<!DOCTYPE[^>]*>/g, "")
      .replace(/\s(width|height)="[^"]*"/g, "")
      .replace(/fill="[^"]*"/g, `fill="${escapeHtml(config.iconColor)}"`);
    iconCache.set(cacheKey, markup);
    return markup;
  } catch {
    const fallback = fallbackIconMarkup(slug, config.iconColor);
    if (fallback) {
      iconCache.set(cacheKey, fallback);
      return fallback;
    }
    return "";
  }
}

function downloadSvg(svg, config) {
  const blob = new Blob([svg || renderBadge(config).svg], { type: "image/svg+xml;charset=utf-8" });
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(blob);
  anchor.download = `${slugify(config.label)}-${slugify(config.message)}.svg`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
  toast("SVG downloaded");
}

async function copyInput(id) {
  const input = document.getElementById(id);
  await copyText(input.value);
  toast("Copied");
}

async function copyText(text) {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const input = document.createElement("textarea");
  input.value = text;
  document.body.append(input);
  input.select();
  document.execCommand("copy");
  input.remove();
}

function makeDataUri(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg).replace(/'/g, "%27").replace(/"/g, "%22")}`;
}

let measureCanvas;
function measure(text, size, bold) {
  if (typeof document !== "undefined") {
    measureCanvas ||= document.createElement("canvas");
    const context = measureCanvas.getContext("2d");
    if (context) {
      context.font = `${bold ? 800 : 400} ${size}px Arial, sans-serif`;
      return context.measureText(text).width;
    }
  }

  const weight = bold ? 0.62 : 0.56;
  return Array.from(text).reduce((total, char) => {
    if (char === " ") return total + size * 0.34;
    if ("ilI1.,'`".includes(char)) return total + size * 0.28;
    if ("mwMW@#%&".includes(char)) return total + size * 0.78;
    return total + size * weight;
  }, 0);
}

function cleanText(value) {
  return String(value || "").trim() || "badge";
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stripHash(value) {
  return String(value).replace("#", "");
}

function fallbackIconMarkup(slug, color) {
  const fill = escapeHtml(color);
  if (slug === "csharp") {
    return `<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>C Sharp</title><path fill="${fill}" d="M12 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0zM9.426 7.12a5.55 5.55 0 011.985.38v1.181a4.5 4.5 0 00-2.25-.566 3.439 3.439 0 00-2.625 1.087 4.099 4.099 0 00-1.012 2.906 3.9 3.9 0 00.945 2.754 3.217 3.217 0 002.482 1.023 4.657 4.657 0 002.464-.634l-.004 1.08a5.543 5.543 0 01-2.625.555 4.211 4.211 0 01-3.228-1.297 4.793 4.793 0 01-1.212-3.409 5.021 5.021 0 011.365-3.663 4.631 4.631 0 013.473-1.392 5.55 5.55 0 01.12-.004 5.55 5.55 0 01.122 0zm5.863.155h.836l-.555 2.652h1.661l.567-2.652h.81l-.555 2.652 1.732-.004-.15.697H17.91l-.412 1.98h1.852l-.176.698h-1.816l-.58 2.625h-.83l.567-2.625h-1.65l-.555 2.625h-.81l.555-2.625h-1.74l.131-.698h1.748l.401-1.976h-1.826l.138-.697h1.826zm.142 3.345L15 12.6h1.673l.423-1.98z"/></svg>`;
  }
  if (slug === "powershell") {
    return `<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>PowerShell</title><path d="M3.5 5.5h17v13h-17z" fill="none" stroke="${fill}" stroke-width="2" rx="2"/><path d="M7 9l3 3-3 3M12.5 15h4.5" fill="none" stroke="${fill}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  return "";
}

const COMPACT_KEYS = {
  label: "l",
  message: "m",
  alt: "a",
  style: "s",
  labelColor: "lc",
  messageColor: "mc",
  textColor: "tc",
  showIcon: "i",
  iconSlug: "is",
  iconColor: "ic",
  customIcon: "cu",
  padding: "p",
  fontSize: "fs",
  radius: "r",
  singleColor: "sc",
  linkEnabled: "le",
  linkUrl: "lu",
  borderEnabled: "be",
  borderColor: "bc",
  borderWidth: "bw",
  borderOpacity: "bo"
};

function encodeConfig(config) {
  const tokens = [];
  Object.keys(DEFAULTS).forEach((key) => {
    if (String(config[key]) === String(DEFAULTS[key])) return;
    const shortKey = COMPACT_KEYS[key] || key;
    if (typeof DEFAULTS[key] === "boolean" && config[key] === true) {
      tokens.push(shortKey);
      return;
    }
    const value = String(config[key]).startsWith("#") ? String(config[key]).slice(1) : String(config[key]);
    tokens.push(`${shortKey}=${encodeURIComponent(value)}`);
  });
  return tokens.length ? tokens.join(";") : "default";
}

function cleanUrl(value) {
  const url = String(value || "").trim();
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
}

function round(value) {
  return Math.round(value * 10) / 10;
}

function slugify(value) {
  return cleanText(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "badge";
}

function hash(value) {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) {
    result = (result << 5) - result + value.charCodeAt(index);
    result |= 0;
  }
  return Math.abs(result).toString(36);
}

function cssEscape(value) {
  if (window.CSS && CSS.escape) return CSS.escape(value);
  return String(value).replace(/"/g, '\\"');
}

let toastTimer;
function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
}

init();
