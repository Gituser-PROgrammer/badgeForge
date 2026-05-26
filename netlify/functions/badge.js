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

const COMPACT_KEYS = {
  l: "label",
  m: "message",
  a: "alt",
  s: "style",
  lc: "labelColor",
  mc: "messageColor",
  tc: "textColor",
  i: "showIcon",
  is: "iconSlug",
  ic: "iconColor",
  cu: "customIcon",
  p: "padding",
  fs: "fontSize",
  r: "radius",
  sc: "singleColor",
  le: "linkEnabled",
  lu: "linkUrl",
  be: "borderEnabled",
  bc: "borderColor",
  bw: "borderWidth",
  bo: "borderOpacity"
};

exports.handler = async (event) => {
  try {
    const config = decodeConfig(event.queryStringParameters?.c || "");
    const svg = await renderBadge(config);
    return {
      statusCode: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=31536000, immutable"
      },
      body: svg
    };
  } catch (error) {
    return {
      statusCode: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: "Invalid badge config"
    };
  }
};

function decodeConfig(value) {
  const config = { ...DEFAULTS };

  if (!value || value === "default") return config;
  if (!value.includes("=") && !value.includes(";")) {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
    const compact = JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
    Object.entries(compact).forEach(([key, val]) => setConfigValue(config, key, val));
    return config;
  }

  value.split(";").filter(Boolean).forEach((token) => {
    const [key, rawValue] = token.split("=");
    const fullKey = COMPACT_KEYS[key] || key;
    if (!Object.prototype.hasOwnProperty.call(DEFAULTS, fullKey)) return;
    if (rawValue === undefined) {
      config[fullKey] = true;
      return;
    }
    const decoded = decodeURIComponent(rawValue);
    config[fullKey] = coerceValue(fullKey, decoded);
  });
  return config;
}

function setConfigValue(config, key, value) {
  const fullKey = COMPACT_KEYS[key] || key;
  if (Object.prototype.hasOwnProperty.call(DEFAULTS, fullKey)) {
    config[fullKey] = coerceValue(fullKey, value);
  }
}

function coerceValue(key, value) {
  if (typeof DEFAULTS[key] === "boolean") return value === true || value === "true" || value === "1";
  if (typeof DEFAULTS[key] === "number") return Number(value) || DEFAULTS[key];
  if ((key.endsWith("Color") || key === "labelColor" || key === "messageColor" || key === "textColor") && /^[0-9a-f]{3,8}$/i.test(String(value))) {
    return `#${value}`;
  }
  return value;
}

async function renderBadge(config) {
  const fontSize = Number(config.fontSize);
  const height = config.style === "for-the-badge" ? 28 : config.style === "plastic" ? 22 : 20;
  const textY = Math.round(height / 2 + fontSize / 2 - 2);
  const iconSize = Math.max(11, Math.min(18, height - 6));
  const singleColor = Boolean(config.singleColor);
  const pad = Math.max(Number(config.padding), 7);
  const iconGap = singleColor ? Math.max(5, Math.round(fontSize * 0.48)) : 5;
  const hasIcon = config.showIcon && (String(config.iconSlug).trim() || String(config.customIcon).trim());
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
  const icon = hasIcon ? await renderIcon(config, iconX, height, iconSize) : "";
  const labelX = pad + iconSpace;
  const messageX = singleColor ? (hasIcon ? centeredStart + iconSpace : width / 2) : labelWidth + pad;
  const textAnchor = singleColor && !hasIcon ? ' text-anchor="middle"' : "";
  const singleTextLength = singleColor ? ` textLength="${round(messageTextWidth)}" lengthAdjust="spacingAndGlyphs"` : "";
  const textNodes = singleColor
    ? `<text x="${round(messageX)}" y="${textY}" font-weight="800"${textAnchor}${singleTextLength}>${escapeHtml(messageText)}</text>`
    : `<text x="${labelX}" y="${textY}" font-weight="700">${escapeHtml(labelText)}</text><text x="${messageX}" y="${textY}" font-weight="400">${escapeHtml(messageText)}</text>`;
  const backgroundNodes = singleColor
    ? `<rect width="${width}" height="${height}" fill="${escapeHtml(config.messageColor)}"/>`
    : `<rect width="${labelWidth}" height="${height}" fill="${escapeHtml(config.labelColor)}"/><rect x="${labelWidth}" width="${messageWidth}" height="${height}" fill="${escapeHtml(config.messageColor)}"/>`;
  const borderWidth = config.borderEnabled ? Math.max(1, Number(config.borderWidth) || 1) : 0;
  const borderInset = borderWidth / 2;
  const borderNode = borderWidth
    ? `<rect x="${borderInset}" y="${borderInset}" width="${Math.max(0, width - borderWidth)}" height="${Math.max(0, height - borderWidth)}" rx="${Math.max(0, radius - borderInset)}" fill="none" stroke="${escapeHtml(config.borderColor)}" stroke-width="${borderWidth}" stroke-opacity="${Number(config.borderOpacity) || 1}" pointer-events="none"/>`
    : "";
  const fallbackAlt = singleColor ? messageText : `${labelText}: ${messageText}`;
  const badgeContent = `<title>${escapeHtml(config.alt || fallbackAlt)}</title><defs>${gradient}</defs><clipPath id="${id}-clip"><rect width="${width}" height="${height}" rx="${radius}" fill="#fff"/></clipPath><g class="badge-surface"${config.linkEnabled && cleanUrl(config.linkUrl) ? ` cursor="pointer"` : ""}><g clip-path="url(#${id}-clip)">${backgroundNodes}${config.style === "plastic" ? `<rect width="${width}" height="${height}" fill="url(#${id}-shine)"/>` : ""}</g>${icon}<g fill="${escapeHtml(config.textColor)}" text-rendering="geometricPrecision"${big} font-size="${fontSize}">${textNodes}</g>${borderNode}</g>`;
  const linkedContent = config.linkEnabled && cleanUrl(config.linkUrl)
    ? `<a href="${escapeHtml(cleanUrl(config.linkUrl))}" target="_blank" rel="noopener noreferrer">${badgeContent}</a>`
    : badgeContent;
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(config.alt || fallbackAlt)}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${linkedContent}</svg>`;
}

async function renderIcon(config, x, height, size) {
  const y = Math.round((height - size) / 2);
  if (config.customIcon) {
    return `<image href="${escapeHtml(config.customIcon)}" x="${round(x)}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  try {
    const response = await fetch(`https://cdn.simpleicons.org/${encodeURIComponent(String(config.iconSlug).trim().toLowerCase())}/${stripHash(config.iconColor)}`);
    if (!response.ok) throw new Error("Icon unavailable");
    const markup = (await response.text())
      .replace(/<\?xml[^>]*>/g, "")
      .replace(/<!DOCTYPE[^>]*>/g, "")
      .replace(/\s(width|height)="[^"]*"/g, "")
      .replace("<svg", `<svg x="${round(x)}" y="${y}" width="${size}" height="${size}"`)
      .replace(/<svg([^>]*)>/, `<svg$1 fill="${escapeHtml(config.iconColor)}">`);
    return markup;
  } catch {
    const fallback = fallbackIconMarkup(String(config.iconSlug).trim().toLowerCase(), config.iconColor);
    if (fallback) {
      return fallback
        .replace("<svg", `<svg x="${round(x)}" y="${y}" width="${size}" height="${size}"`)
        .replace(/<svg([^>]*)>/, `<svg$1 fill="${escapeHtml(config.iconColor)}">`);
    }
    return `<rect x="${round(x)}" y="${y}" width="${size}" height="${size}" rx="2" fill="${escapeHtml(config.iconColor)}" opacity=".9"/>`;
  }
}

function measure(text, size, bold) {
  const weight = bold ? 0.58 : 0.54;
  return Array.from(String(text)).reduce((total, char) => {
    if (char === " ") return total + size * 0.34;
    if ("ilI1.,'`".includes(char)) return total + size * 0.28;
    if ("mwMW@#%&".includes(char)) return total + size * 0.76;
    return total + size * weight;
  }, 0);
}

function cleanText(value) {
  return String(value || "").trim() || "badge";
}

function cleanUrl(value) {
  const url = String(value || "").trim();
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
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

function round(value) {
  return Math.round(value * 10) / 10;
}

function hash(value) {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) {
    result = (result << 5) - result + value.charCodeAt(index);
    result |= 0;
  }
  return Math.abs(result).toString(36);
}
