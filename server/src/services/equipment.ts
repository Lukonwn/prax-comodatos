import { z } from 'zod';
import { query, withTransaction } from '../database/pool';
import { CATEGORY_SLUGS } from '../utils/categories';
import { ApiError } from '../utils/errors';

export const equipmentSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(600).default(''),
  category: z.enum(CATEGORY_SLUGS),
  active: z.boolean().default(true),
});
export const equipmentPatchSchema = equipmentSchema.partial().extend({ sort_order: z.number().int().min(0).max(100000).optional() });

const imageUrlSql = `COALESCE(CASE WHEN image_data IS NOT NULL THEN '/api/equipment/' || id || '/image?v=' || extract(epoch FROM updated_at)::bigint END, image_url)`;

const mapPublic = (r: any) => ({
  id: Number(r.id),
  name: r.name,
  description: r.description,
  category: r.category,
  imageUrl: r.image_url,
});

export async function listPublic() {
  const { rows } = await query(
    `SELECT id, name, description, category, ${imageUrlSql} AS image_url
       FROM equipment WHERE active ORDER BY sort_order, id`,
  );
  return rows.map(mapPublic);
}

export async function listAdmin() {
  const { rows } = await query(
    `SELECT e.id, e.name, e.description, e.category, ${imageUrlSql} AS image_url, e.active, e.sort_order,
            (SELECT count(*)::int FROM registration_equipment re WHERE re.equipment_id = e.id) AS requests
       FROM equipment e ORDER BY e.sort_order, e.id`,
  );
  return rows.map((r) => ({ ...mapPublic(r), active: r.active, sortOrder: r.sort_order, requests: r.requests }));
}

export async function getImage(id: number) {
  const { rows } = await query('SELECT image_data, image_mime, updated_at FROM equipment WHERE id = $1 AND image_data IS NOT NULL', [id]);
  return rows[0] ?? null;
}

export interface UploadedImage {
  buffer: Buffer;
  mime: string;
}

/** Valida o conteúdo real do arquivo (magic bytes), não apenas o mimetype informado. */
export function detectImageMime(buf: Buffer): string | null {
  if (buf.length > 12 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

export async function createEquipment(input: z.infer<typeof equipmentSchema>, image?: UploadedImage) {
  const { rows } = await query(
    `INSERT INTO equipment (name, description, category, active, image_data, image_mime, sort_order)
     VALUES ($1,$2,$3,$4,$5,$6, COALESCE((SELECT max(sort_order) + 10 FROM equipment), 10)) RETURNING id`,
    [input.name, input.description, input.category, input.active, image?.buffer ?? null, image?.mime ?? null],
  );
  return Number(rows[0].id);
}

export async function updateEquipment(id: number, patch: z.infer<typeof equipmentPatchSchema>, image?: UploadedImage) {
  const sets: string[] = [];
  const params: unknown[] = [];
  const add = (col: string, v: unknown) => {
    params.push(v);
    sets.push(`${col} = $${params.length}`);
  };
  if (patch.name !== undefined) add('name', patch.name);
  if (patch.description !== undefined) add('description', patch.description);
  if (patch.category !== undefined) add('category', patch.category);
  if (patch.active !== undefined) add('active', patch.active);
  if (patch.sort_order !== undefined) add('sort_order', patch.sort_order);
  if (image) {
    add('image_data', image.buffer);
    add('image_mime', image.mime);
  }
  if (!sets.length) throw new ApiError(400, 'empty_patch', 'Nada para atualizar.');
  params.push(id);
  const res = await query(`UPDATE equipment SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING id`, params);
  if (!res.rowCount) throw new ApiError(404, 'not_found', 'Equipamento não encontrado.');
}

export async function reorderEquipment(ids: number[]) {
  await withTransaction(async (c) => {
    for (let i = 0; i < ids.length; i++) await c.query('UPDATE equipment SET sort_order = $1 WHERE id = $2', [(i + 1) * 10, ids[i]]);
  });
}

/** Remove se nunca foi solicitado; caso contrário apenas desativa (preserva o histórico). */
export async function deleteEquipment(id: number): Promise<'deleted' | 'deactivated'> {
  const used = await query('SELECT 1 FROM registration_equipment WHERE equipment_id = $1 LIMIT 1', [id]);
  if (used.rowCount) {
    const r = await query('UPDATE equipment SET active = false WHERE id = $1', [id]);
    if (!r.rowCount) throw new ApiError(404, 'not_found', 'Equipamento não encontrado.');
    return 'deactivated';
  }
  const r = await query('DELETE FROM equipment WHERE id = $1', [id]);
  if (!r.rowCount) throw new ApiError(404, 'not_found', 'Equipamento não encontrado.');
  return 'deleted';
}
