import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PinTypeSchema = z.enum(['power', 'control', 'neutral', 'pe']);

export const PinSchema = z
  .object({
    id: z.string(),
    label: z.string(),
    x: z.number(),
    y: z.number(),
    type: PinTypeSchema,
  })
  .refine(
    (pin) =>
      Number.isInteger(pin.x) &&
      Number.isInteger(pin.y) &&
      pin.x % 10 === 0 &&
      pin.y % 10 === 0,
    {
      message: 'Pin coordinates (x, y) must be exact multiples of 10',
    }
  );

const SymbolMetaSchema = z.object({
  id: z.string(),
  name: z.string(),
  pins: z.array(PinSchema),
});

const metaDir = path.resolve(__dirname, '../../packages/symbol-assets/meta');

if (!fs.existsSync(metaDir)) {
  console.error(`❌ Directory not found: ${metaDir}`);
  process.exit(1);
}

const files = fs.readdirSync(metaDir).filter((f) => f.endsWith('.meta.json'));
let errorCount = 0;

for (const file of files) {
  const filePath = path.join(metaDir, file);
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    SymbolMetaSchema.parse(raw);
  } catch (err) {
    console.error(`❌ Validation failed for ${file}:`, err.message || err);
    errorCount++;
  }
}

if (errorCount > 0) {
  console.error(`❌ Failed with ${errorCount} invalid symbol metadata files.`);
  process.exit(1);
} else {
  console.log(`✅ ALL_SYMBOLS_OK (${files.length} symbols verified)`);
  process.exit(0);
}
