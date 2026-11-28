-- Aponta os equipamentos semeados para as fotografias (.webp) e adiciona a cadeira empilhável.
-- Só altera linhas que ainda usam a imagem provisória original (preserva o que o painel já mudou).
UPDATE equipment e SET image_url = m.photo
FROM (VALUES
  ('/images/equipment/geladeira-1-porta.svg',  '/images/equipment/refrigerator-single.webp'),
  ('/images/equipment/geladeira-2-portas.svg', '/images/equipment/refrigerator-double.webp'),
  ('/images/equipment/geladeira-3-portas.svg', '/images/equipment/refrigerator-triple.webp'),
  ('/images/equipment/freezer-horizontal.svg', '/images/equipment/freezer-horizontal.webp'),
  ('/images/equipment/balcao-refrigerado.svg', '/images/equipment/refrigerated-counter.webp'),
  ('/images/equipment/expositor.svg',          '/images/equipment/display-cooler.webp'),
  ('/images/equipment/cooler.svg',             '/images/equipment/cooler.webp'),
  ('/images/equipment/post-mix.svg',           '/images/equipment/post-mix.webp'),
  ('/images/equipment/expositor-balcao.svg',   '/images/equipment/countertop-display.webp'),
  ('/images/equipment/mesa.svg',               '/images/equipment/tables.webp'),
  ('/images/equipment/cadeira.svg',            '/images/equipment/chairs.webp')
) AS m(old, photo)
WHERE e.image_url = m.old AND e.image_data IS NULL;

INSERT INTO equipment (name, description, category, image_url, sort_order)
SELECT 'Cadeira empilhável', 'Cadeiras empilháveis que facilitam a organização e o armazenamento do salão.', 'cadeira',
       '/images/equipment/stackable-chair.webp', 130
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Cadeira empilhável');
