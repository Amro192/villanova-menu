// Usage: node build.mjs <address of the page>
import { mkdir, rm, writeFile, copyFile, readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import QRCode from "qrcode";
import jsQR from "jsqr";

const url = process.argv[2];
if (!url) throw new Error("Give the address of the page.");
await rm("docs", { recursive: true, force: true });
await rm("qr", { recursive: true, force: true });
await mkdir("docs");
await mkdir("qr");

execFileSync("bun", ["build", "src/menu.js", "--minify", "--outdir", "docs"], { stdio: "inherit" });
await copyFile("src/index.html", "docs/index.html");
// The third picture ends in a black line from the screenshot, so its last 8 columns are left out.
for (const [name, width, height] of [["1.png", 1414, 2000], ["2.png", 1257, 1779], ["3.png", 1256, 1778]])
  await sharp(`images/${name}`).extract({ left: 0, top: 0, width, height }).webp({ quality: 88, smartSubsample: true }).toFile(`docs/${name[0]}.webp`);
const mark = () => sharp("images/logo.png").extract({ left: 163, top: 163, width: 620, height: 620 });
await mark().resize(256).webp({ quality: 92 }).toFile("docs/logo.webp");
await sharp("images/logo.png").resize(180).png().toFile("docs/icon.png");

// The highest error correction leaves room for the logo in the middle.
const code = QRCode.create(url, { errorCorrectionLevel: "H" });
const n = code.modules.size, quiet = 4, size = n + quiet * 2;
let box = Math.round(n * 0.24);
if ((n - box) % 2) box++;
const start = (n - box) / 2;
let path = "";
for (let y = 0; y < n; y++)
  for (let x = 0; x < n; x++)
    if (code.modules.get(y, x) && !(x >= start && x < start + box && y >= start && y < start + box))
      path += `M${x + quiet} ${y + quiet}h1v1h-1z`;
const logo = (await mark().resize(400).png().toBuffer()).toString("base64");
const at = start + quiet + 0.5, side = box - 1;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="1200" height="1200"><rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#2c5272" shape-rendering="crispEdges"/><clipPath id="c"><rect x="${at}" y="${at}" width="${side}" height="${side}" rx="${side / 5}"/></clipPath><image href="data:image/png;base64,${logo}" x="${at}" y="${at}" width="${side}" height="${side}" clip-path="url(#c)"/></svg>`;
// GitHub Pages serves the folder as it is.
await writeFile("docs/.nojekyll", "");
await writeFile("qr/villanova-menu-qr.svg", svg);
await sharp(Buffer.from(svg), { density: 300 }).resize(2000).png().toFile("qr/villanova-menu-qr.png");

// Read it back, also small, blurred and tilted, as a phone would see it.
for (const [name, change] of [["full", (i) => i], ["small, blurred", (i) => i.resize(180).blur(1)], ["tilted", (i) => i.resize(500).rotate(17, { background: "#fff" })], ["dim", (i) => i.resize(400).linear(0.45, 20)]]) {
  const { data, info } = await change(sharp(await readFile("qr/villanova-menu-qr.png"))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const read = jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data;
  console.log(name, read === url ? "ok" : `FAILED ${read}`);
}
