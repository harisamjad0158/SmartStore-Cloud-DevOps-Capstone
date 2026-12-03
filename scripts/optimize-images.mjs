import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";

const source = path.join(
  os.homedir(),
  "smartstore-original-images"
);

const target = path.resolve("public/images/products");

const products = [
  "samsung-galaxy-s26-ultra",
  "samsung-galaxy-s26-plus",
  "samsung-galaxy-s26",
  "apple-iphone-16",
  "macbook-air-m2",
  "sony-wh-1000xm5",
  "apple-airpods-pro",
  "apple-watch-series-10",
  "sony-playstation-5",
  "apple-ipad-air",
];

await fs.mkdir(target, { recursive: true });

const files = await fs.readdir(source);

let passed = 0;
let failed = 0;

for (const slug of products) {
  try {
    const matches = files.filter(
      file => path.parse(file).name === slug &&
      /\.(jpg|jpeg|png|webp|avif)$/i.test(file)
    );

    if (matches.length !== 1) {
      throw new Error(
        `Expected one source image, found ${matches.length}`
      );
    }

    const output = path.join(target, `${slug}.webp`);

    await sharp(path.join(source, matches[0]))
      .rotate()
      .resize(1000, 1000, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 85 })
      .toFile(output);

    const metadata = await sharp(output).metadata();

    if (
      metadata.format !== "webp" ||
      !metadata.width ||
      !metadata.height ||
      metadata.width > 1000 ||
      metadata.height > 1000
    ) {
      throw new Error("Invalid optimized image");
    }

    const stats = await fs.stat(output);

    console.log(
      `\x1b[32mPASS: ${slug} | ` +
      `${metadata.width}x${metadata.height} | ` +
      `${Math.round(stats.size / 1024)} KB\x1b[0m`
    );

    passed++;
  } catch (error) {
    console.error(
      `\x1b[31mFAIL: ${slug}: ${error.message}\x1b[0m`
    );

    failed++;
  }
}

console.log(`Passed: ${passed}/${products.length}`);
console.log(`Failed: ${failed}`);

process.exitCode = failed > 0 ? 1 : 0;
