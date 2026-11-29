// Kopjon skedarët e nevojshëm për OCR (leximi i fotove) te public/ocr, që aplikacioni të punojë
// plotësisht OFFLINE: worker-i dhe berthama WASM e tesseract.js + të dhënat e gjuhëve (sqi, eng).
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const cel = path.resolve('public/ocr'); fs.rmSync(cel, { recursive: true, force: true });
fs.mkdirSync(path.join(cel, 'lang'), { recursive: true });
const core = 'node_modules/tesseract.js-core';
for (const f of ['tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js']) fs.copyFileSync(path.join(core, f), path.join(cel, f));
fs.copyFileSync('node_modules/tesseract.js/dist/worker.min.js', path.join(cel, 'worker.min.js'));
// Android heq prapashtesën .gz nga asset-et, prandaj i shpaketojmë këtu (APK-ja i ngjesh vetë).
for (const f of fs.readdirSync('ocr-data')) fs.writeFileSync(path.join(cel, 'lang', f.replace(/\.gz$/, '')), zlib.gunzipSync(fs.readFileSync(path.join('ocr-data', f))));
console.log('OCR assets ->', cel);
