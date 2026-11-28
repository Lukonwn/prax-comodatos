-- Configurações padrão (idempotente)
INSERT INTO settings (key, value) VALUES
  ('business_name', 'PRAX COMODATOS'),
  ('app_download_url', ''),
  ('app_download_enabled', 'false'),
  ('whatsapp_url', '')
ON CONFLICT (key) DO NOTHING;

-- Catálogo inicial: só é inserido se a tabela estiver vazia.
-- As imagens iniciais são ilustrações; substitua por fotografias pelo painel.
INSERT INTO equipment (name, description, category, image_url, sort_order)
SELECT * FROM (VALUES
  ('Geladeira vertical 1 porta',  'Refrigerador vertical com porta de vidro para exposição de bebidas e produtos gelados.', 'geladeira-1-porta',  '/images/equipment/geladeira-1-porta.svg',  10),
  ('Geladeira vertical 2 portas', 'Refrigerador vertical de duas portas de vidro para maior volume de exposição.',          'geladeira-2-portas', '/images/equipment/geladeira-2-portas.svg', 20),
  ('Geladeira vertical 3 portas', 'Refrigerador vertical de três portas de vidro para operações de alto giro.',             'geladeira-3-portas', '/images/equipment/geladeira-3-portas.svg', 30),
  ('Balcão refrigerado',          'Balcão refrigerado para atendimento, conservação e exposição de produtos.',              'balcao-refrigerado', '/images/equipment/balcao-refrigerado.svg', 40),
  ('Expositor',                   'Expositor para organizar e destacar produtos no ponto de venda.',                        'expositor',          '/images/equipment/expositor.svg',          50),
  ('Cooler',                      'Cooler para conservação e exposição de bebidas.',                                        'cooler',             '/images/equipment/cooler.svg',             60),
  ('Post-Mix',                    'Equipamento Post-Mix para o preparo e a dispensa de bebidas.',                           'post-mix',           '/images/equipment/post-mix.svg',           70),
  ('Mesa',                        'Mesas para acomodar clientes no seu estabelecimento.',                                   'mesa',               '/images/equipment/mesa.svg',               80),
  ('Cadeira',                     'Cadeiras para acomodar clientes no seu estabelecimento.',                                'cadeira',            '/images/equipment/cadeira.svg',            90)
) AS v(name, description, category, image_url, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM equipment);
