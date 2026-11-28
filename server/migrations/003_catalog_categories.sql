-- Novas categorias do catálogo: freezer horizontal, expositor refrigerado e expositor de balcão.
-- O antigo "expositor" passa a ser "expositor-refrigerado". Preserva edições feitas pelo painel.
ALTER TABLE equipment DROP CONSTRAINT IF EXISTS equipment_category_check;
UPDATE equipment SET category = 'expositor-refrigerado' WHERE category = 'expositor';
ALTER TABLE equipment ADD CONSTRAINT equipment_category_check CHECK (category IN (
  'geladeira-1-porta','geladeira-2-portas','geladeira-3-portas',
  'freezer-horizontal','balcao-refrigerado','expositor-refrigerado',
  'cooler','post-mix','expositor-balcao','mesa','cadeira'));

UPDATE equipment SET name = 'Expositor refrigerado',
  description = 'Expositor refrigerado para destacar e conservar produtos no ponto de venda.'
 WHERE category = 'expositor-refrigerado' AND name = 'Expositor';

INSERT INTO equipment (name, description, category, image_url, sort_order)
SELECT v.* FROM (VALUES
  ('Freezer horizontal',  'Freezer horizontal para conservação de congelados e bebidas em grande volume.', 'freezer-horizontal', '/images/equipment/freezer-horizontal.svg', 110),
  ('Expositor de balcão', 'Expositor compacto de balcão para produtos de venda por impulso.',               'expositor-balcao',   '/images/equipment/expositor-balcao.svg',   120)
) AS v(name, description, category, image_url, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM equipment e WHERE e.category = v.category);
