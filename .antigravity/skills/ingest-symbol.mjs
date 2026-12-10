import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';
import potrace from 'potrace';
import { optimize } from 'svgo';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const traceAsync = promisify(potrace.trace);

const RAW_DIR = path.resolve(__dirname, '../../raw_symbols');
const SVG_DIR = path.resolve(__dirname, '../../packages/symbol-assets/svg');
const META_DIR = path.resolve(__dirname, '../../packages/symbol-assets/meta');

function roundTo10(val) {
  return Math.round(val / 10) * 10;
}

export async function processImage(fileName) {
  const ext = path.extname(fileName).toLowerCase();
  if (!['.png', '.jpg', '.jpeg'].includes(ext)) {
    return null;
  }

  const baseName = path.basename(fileName, ext);
  const inputPath = path.join(RAW_DIR, fileName);

  const bwBuffer = await sharp(inputPath)
    .grayscale()
    .normalize()
    .threshold(128)
    .png()
    .toBuffer();

  const rawSvg = await traceAsync(bwBuffer, {
    threshold: 128,
    optTolerance: 0.4,
    turnPolicy: potrace.Potrace.TURNPOLICY_MINORITY,
  });

  const svgoResult = optimize(rawSvg, {
    multipass: true,
    plugins: [
      'removeDimensions',
      {
        name: 'prefixIds',
        params: { prefix: `${baseName}_` },
      },
    ],
  });

  let finalSvg = svgoResult.data;
  if (/stroke="[^"]*"/.test(finalSvg)) {
    finalSvg = finalSvg.replace(/stroke="[^"]*"/g, 'stroke="currentColor"');
  } else {
    finalSvg = finalSvg.replace(/<svg\b([^>]*)>/, '<svg$1 stroke="currentColor">');
  }

  const svgOutputPath = path.join(SVG_DIR, `${baseName}.svg`);
  fs.writeFileSync(svgOutputPath, finalSvg, 'utf-8');

  const metaOutputPath = path.join(META_DIR, `${baseName}.meta.json`);
  if (!fs.existsSync(metaOutputPath)) {
    const metaTemplate = {
      id: baseName,
      name: `Símbolo ${baseName}`,
      category: 'contactor',
      dinWidthMm: 18,
      powerLossW: 1.0,
      thermalZone: 'control_logic',
      pins: [
        { id: '1', label: '1', x: roundTo10(10), y: roundTo10(0), type: 'power' },
        { id: '2', label: '2', x: roundTo10(10), y: roundTo10(60), type: 'power' },
      ],
    };
    fs.writeFileSync(metaOutputPath, JSON.stringify(metaTemplate, null, 2), 'utf-8');
  }

  return { baseName, svgOutputPath, metaOutputPath };
}

async function run() {
  if (!fs.existsSync(RAW_DIR)) {
    fs.mkdirSync(RAW_DIR, { recursive: true });
  }
  fs.mkdirSync(SVG_DIR, { recursive: true });
  fs.mkdirSync(META_DIR, { recursive: true });

  const files = fs.readdirSync(RAW_DIR);
  const results = [];

  for (const file of files) {
    const res = await processImage(file);
    if (res) results.push(res);
  }

  console.log(`[INGEST] Procesados ${results.length} símbolos desde raw_symbols/`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  run().catch((err) => {
    console.error('[INGEST_ERROR]', err.message || err);
    process.exit(1);
  });
}
