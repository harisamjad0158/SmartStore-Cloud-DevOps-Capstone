import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";

const source = path.join(
  os.homedir(),
  "smartstore-original-images"
);

const destination = path.resolve(
  "public/images/products"
);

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

await fs.mkdir(destination, { recursive: true });

let passed = 0;
let failed = 0;
let originalBytes = 0;
let optimizedBytes = 0;

for (const name of products) {
  try {
    const input = path.join(source, `${name}.png`);
    const output = path.join(destination, `${name}.webp`);

    const before = await fs.stat(input);
    const inputMetadata = await sharp(input).metadata();

    if (inputMetadata.format !== "png") {
      throw new Error("Source is not a valid PNG");
    }

    await sharp(input)
      .rotate()
      .resize(1000, 1000, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 85 })
      .toFile(output);

    const after = await fs.stat(output);
    const metadata = await sharp(output).metadata();

    if (
      metadata.format !== "webp" ||
      !metadata.width ||
      !metadata.height ||
      metadata.width > 1000 ||
      metadata.height > 1000
    ) {
      throw new Error("Invalid output image");
    }

    originalBytes += before.size;
    optimizedBytes += after.size;

    console.log(
      `\x1b[32mPASS: ${name} | ` +
      `${metadata.width}x${metadata.height} | ` +
      `${(before.size / 1024).toFixed(1)} KB -> ` +
      `${(after.size / 1024).toFixed(1)} KB\x1b[0m`
    );

    passed++;
  } catch (error) {
    console.error(
      `\x1b[31mFAIL: ${name}: ${error.message}\x1b[0m`
    );
    failed++;
  }
}

console.log("\n===== OPTIMIZATION SUMMARY =====");
console.log(`Passed: ${passed}/${products.length}`);
console.log(`Failed: ${failed}`);
console.log(`Original: ${(originalBytes / 1024).toFixed(1)} KB`);
console.log(`Optimized: ${(optimizedBytes / 1024).toFixed(1)} KB`);

if (originalBytes > 0) {
  const saved = (1 - optimizedBytes / originalBytes) * 100;
  console.log(`Storage reduction: ${saved.toFixed(2)}%`);
}

process.exitCode = failed ? 1 : 0;
