// PWA ikonlarını üretir: node scripts/icons.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const svg = (pad) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${pad ? 0 : 112}" fill="#2f6f5e"/>
  <g transform="translate(${pad ? 96 : 76} ${pad ? 110 : 96}) scale(${pad ? 0.625 : 0.7})" fill="none" stroke="#faf9f6" stroke-width="34" stroke-linejoin="round" stroke-linecap="round">
    <path d="M190 60 L120 100 L40 170 L110 230 L150 200 L150 440 L362 440 L362 200 L402 230 L472 170 L392 100 L322 60 C300 110 212 110 190 60 Z"/>
  </g>
</svg>`;

mkdirSync("public/icons", { recursive: true });
await sharp(Buffer.from(svg(false))).resize(192, 192).png().toFile("public/icons/icon-192.png");
await sharp(Buffer.from(svg(false))).resize(512, 512).png().toFile("public/icons/icon-512.png");
await sharp(Buffer.from(svg(true))).resize(512, 512).png().toFile("public/icons/icon-512-maskable.png");
await sharp(Buffer.from(svg(false))).resize(180, 180).png().toFile("public/icons/apple-touch-icon.png");
console.log("ikonlar üretildi");
