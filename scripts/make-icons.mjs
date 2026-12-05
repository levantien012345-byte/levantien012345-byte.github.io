import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";

/** Dragon face in the existing red and gold, with the store name. */
function icon(wordmark) {
  const label = wordmark
    ? `<text x="32" y="58.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="5.4" font-weight="700" fill="#FFF6E4">SayHi</text>
       <text x="32" y="53.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="3.1" font-weight="700" fill="#FFF6E4">Chinese</text>`
    : "";
  const face = wordmark ? 30 : 34;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#E23D2B"/>
  <ellipse cx="16" cy="12" rx="4" ry="7" fill="#F6C453" transform="rotate(-28 16 12)"/>
  <ellipse cx="48" cy="12" rx="4" ry="7" fill="#F6C453" transform="rotate(28 48 12)"/>
  <circle cx="32" cy="${face}" r="${wordmark ? 15 : 18}" fill="#F6C453"/>
  <ellipse cx="32" cy="${face + 4}" rx="8" ry="5.5" fill="#FFF6E4"/>
  <circle cx="26.5" cy="${face - 1}" r="2.1" fill="#2A1B14"/>
  <circle cx="37.5" cy="${face - 1}" r="2.1" fill="#2A1B14"/>
  <circle cx="22" cy="${face + 3}" r="1.7" fill="#F09A8E"/>
  <circle cx="42" cy="${face + 3}" r="1.7" fill="#F09A8E"/>
  <path d="M26 ${face + 6} Q32 ${face + 11} 38 ${face + 6}" fill="none" stroke="#2A1B14" stroke-width="1.8" stroke-linecap="round"/>
  ${label}
</svg>`;
}

function splash(width, height) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#FFF3E4"/>
  <g transform="translate(${width / 2 - 180} ${height / 2 - 280})">
    <rect width="360" height="360" rx="80" fill="#E23D2B"/>
    <ellipse cx="90" cy="78" rx="22" ry="40" fill="#F6C453" transform="rotate(-28 90 78)"/>
    <ellipse cx="270" cy="78" rx="22" ry="40" fill="#F6C453" transform="rotate(28 270 78)"/>
    <circle cx="180" cy="190" r="100" fill="#F6C453"/>
    <ellipse cx="180" cy="220" rx="54" ry="38" fill="#FFF6E4"/>
    <circle cx="146" cy="176" r="12" fill="#2A1B14"/>
    <circle cx="214" cy="176" r="12" fill="#2A1B14"/>
    <circle cx="118" cy="210" r="10" fill="#F09A8E"/>
    <circle cx="242" cy="210" r="10" fill="#F09A8E"/>
    <path d="M140 230 Q180 268 220 230" fill="none" stroke="#2A1B14" stroke-width="10" stroke-linecap="round"/>
  </g>
  <text x="${width / 2}" y="${height / 2 + 180}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="72" font-weight="700" fill="#E23D2B">Chinese SayHi</text>
  <text x="${width / 2}" y="${height / 2 + 250}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="36" fill="#6f5648">Learn Mandarin</text>
</svg>`;
}

function png(svg, width, height) {
  return new Resvg(svg, { fitTo: height ? { mode: "width", value: width } : { mode: "width", value: width } }).render().asPng();
}

const root = process.cwd();
const dir = join(root, "public/icons");
const splashDir = join(root, "public/splash");
const resources = join(root, "resources");
mkdirSync(dir, { recursive: true });
mkdirSync(splashDir, { recursive: true });
mkdirSync(resources, { recursive: true });

const marked = icon(true);
writeFileSync(join(dir, "icon-192.png"), png(marked, 192));
writeFileSync(join(dir, "icon-512.png"), png(marked, 512));
writeFileSync(join(dir, "icon-maskable.png"), png(marked, 512));
writeFileSync(join(dir, "apple-touch-icon.png"), png(marked, 180));
writeFileSync(join(resources, "icon.png"), png(marked, 1024));

for (const [name, width, height] of [
  ["iphone-6.7.png", 1290, 2796],
  ["iphone-6.5.png", 1284, 2778],
  ["android-phone.png", 1080, 1920],
]) {
  const svg = splash(width, height);
  const rendered = new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng();
  writeFileSync(join(splashDir, name), rendered);
}
const square = new Resvg(splash(2732, 2732), { fitTo: { mode: "width", value: 2732 } }).render().asPng();
writeFileSync(join(resources, "splash.png"), square);
console.log("icons and splash ready");
