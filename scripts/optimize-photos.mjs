// Converte as fotografias originais em WebP otimizado para a web.
// Uso: npm run photos            (lê assets/photos-source → grava em client/public/images)
// Nomes esperados (extensão jpg, jpeg, png, webp ou avif):
//   equipment/{refrigerator-single,refrigerator-double,refrigerator-triple,freezer-horizontal,refrigerated-counter,
//              display-cooler,cooler,post-mix,countertop-display,tables,chairs}
//   hero/hero-store      about/establishment-1   about/establishment-2
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? path.resolve(process.argv[i + 1]) : d; };
const SRC = arg('src', path.join(root, 'assets/photos-source'));
const OUT = arg('out', path.join(root, 'client/public/images'));

const PRESETS = {
  equipment: { width: 1200, height: 900, fit: 'contain', quality: 82 }, // 4:3, equipamento inteiro sobre branco
  hero: { width: 1920, height: 1080, fit: 'cover', position: 'attention', quality: 78 },
  about: { width: 900, height: 1200, fit: 'cover', position: 'attention', quality: 80 },
};
const EXT = /\.(jpe?g|png|webp|avif)$/i;
let done = 0, small = 0;

for (const [kind, preset] of Object.entries(PRESETS)) {
  const dir = path.join(SRC, kind);
  if (!existsSync(dir)) continue;
  mkdirSync(path.join(OUT, kind), { recursive: true });
  for (const file of readdirSync(dir).filter((f) => EXT.test(f))) {
    const name = file.replace(EXT, '');
    const meta = await sharp(path.join(dir, file)).metadata();
    const minW = kind === 'equipment' ? 900 : kind === 'hero' ? 1600 : 700;
    const warn = (meta.width ?? 0) < minW ? `  ⚠ largura ${meta.width}px < ${minW}px recomendados (pode ficar pouco nítida)` : '';
    if (warn) small++;
    const { width, height, quality, ...rest } = preset;
    const out = path.join(OUT, kind, `${name}.webp`);
    let img = sharp(path.join(dir, file)).rotate();
    if (kind === 'equipment') {
      // Equipamento inteiro (contain) sobre o próprio fundo desfocado: fotos de estúdio ficam brancas; recortes de ambiente ficam contínuos.
      const buf = await img.toBuffer();
      const bg = await sharp(buf).resize(width, height, { fit: 'cover' }).blur(28).modulate({ brightness: 0.92 }).toBuffer();
      const fg = await sharp(buf).resize(width, height, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
      await sharp(bg).composite([{ input: fg }]).webp({ quality, effort: 5 }).toFile(out);
    } else {
      await img.resize(width, height, { ...rest }).webp({ quality, effort: 5 }).toFile(out);
      if (kind === 'hero') {
        // Variantes responsivas para srcset (celular carrega a menor)
        for (const w of [960, 1440]) await sharp(await img.clone().toBuffer()).resize(w, Math.round((w * 9) / 16), { fit: 'cover', position: 'attention' }).webp({ quality: 76, effort: 5 }).toFile(path.join(OUT, kind, `${name}-${w}.webp`));
      }
    }
    console.log(`${kind}/${file} → ${path.relative(root, out)} (${Math.round(statSync(out).size / 1024)} KB)${warn}`);
    done++;
  }
}
console.log(done ? `\n${done} imagem(ns) otimizada(s)${small ? `, ${small} com resolução baixa` : ''}.` : 'Nenhuma foto encontrada em assets/photos-source/.');
