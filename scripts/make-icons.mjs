import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";

const icon = (size, pad) => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${pad ? 14 : 16}" fill="#E23D2B"/>
  <ellipse cx="16" cy="16" rx="4" ry="7" fill="#F6C453" transform="rotate(-28 16 16)"/>
  <ellipse cx="48" cy="16" rx="4" ry="7" fill="#F6C453" transform="rotate(28 48 16)"/>
  <circle cx="32" cy="34" r="18" fill="#F6C453"/>
  <ellipse cx="32" cy="39" rx="10" ry="7" fill="#FFF6E4"/>
  <circle cx="25" cy="32" r="2.4" fill="#2A1B14"/>
  <circle cx="39" cy="32" r="2.4" fill="#2A1B14"/>
  <circle cx="20" cy="37" r="2" fill="#F09A8E"/>
  <circle cx="44" cy="37" r="2" fill="#F09A8E"/>
  <path d="M24 40 Q32 47 40 40" fill="none" stroke="#2A1B14" stroke-width="2" stroke-linecap="round"/>
</svg>`;

const dir = join(process.cwd(), "public/icons");
mkdirSync(dir, { recursive: true });

function png(svg, width) {
  return new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng();
}

writeFileSync(join(dir, "icon-192.png"), png(icon(192, false), 192));
writeFileSync(join(dir, "icon-512.png"), png(icon(512, false), 512));
writeFileSync(join(dir, "icon-maskable.png"), png(icon(512, true), 512));
writeFileSync(join(dir, "apple-touch-icon.png"), png(icon(180, false), 180));
console.log("icons ready");
