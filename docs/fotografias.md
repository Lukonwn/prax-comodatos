# Fotografias do site — guia de produção e instalação

O site já está pronto para fotografias reais. Enquanto elas não existirem, o catálogo usa imagens provisórias (ilustrações) e o hero fica só com o fundo azul. **Nada depende de URL externa.**

## Como instalar as fotos (sem mexer em código)

1. Coloque os arquivos originais (JPG, PNG, WebP ou AVIF) em `assets/photos-source/` com **exatamente** estes nomes:

| Pasta | Arquivo | Conteúdo |
|---|---|---|
| `equipment/` | `refrigerator-single` | Geladeira expositora de 1 porta |
| | `refrigerator-double` | Geladeira expositora de 2 portas |
| | `refrigerator-triple` | Geladeira expositora de 3 portas |
| | `freezer-horizontal` | Freezer horizontal |
| | `refrigerated-counter` | Balcão refrigerado |
| | `display-cooler` | Expositor refrigerado |
| | `cooler` | Cooler |
| | `post-mix` | Post-Mix |
| | `countertop-display` | Expositor de balcão |
| | `tables` | Mesas |
| | `chairs` | Cadeiras |
| `hero/` | `hero-store` | Foto larga do hero (equipamentos refrigerados em loja) |
| `about/` | `establishment-1`, `establishment-2` | Fotos verticais de estabelecimentos (opcional) |

2. Rode `npm run photos`. O script gera os WebP otimizados em `client/public/images/{equipment,hero,about}/` (equipamentos em 1200×900 sobre branco, hero em 1920×1080, institucionais em 900×1200) e avisa se alguma foto tem resolução baixa.
3. Faça commit dos `.webp` gerados e publique. A fotografia do repositório tem prioridade sobre as imagens provisórias.

**Alternativa sem deploy:** no painel, em *Equipamentos → Editar → Imagem*, envie a foto de cada item (PNG/JPG/WebP, até 2 MB). A imagem enviada pelo painel tem prioridade sobre todas as outras.

## Padrão das fotografias de equipamento

- Proporção **4:3**, mínimo **1600×1200 px**. Equipamento **inteiro**, centralizado, com folga de ~8% nas bordas.
- Fundo branco liso (estúdio) com sombra suave no chão. Ligeiro ângulo 3/4 frontal. Mesma luz e mesmo enquadramento em todas, para a grade ficar uniforme.
- Vidros transparentes, prateleiras, portas e iluminação interna ligada. Produtos dentro (garrafas, latas) **sem rótulos ou logotipos legíveis**.
- Sem texto, sem marca d'água, sem logotipo de fabricante ou de refrigerante (a menos que haja autorização por escrito).
- Prioridade de origem: fotos reais dos equipamentos > fotos de fornecedores autorizados (com permissão de uso) > fotos próprias > imagens geradas por IA com aparência fotográfica.

## Prompts para gerar imagens por IA (se não houver fotos reais)

Gere **uma imagem por equipamento**, nunca colagens. Cole o bloco de estilo antes de cada prompt.

**Bloco de estilo (todos os equipamentos):**
> Professional commercial product photograph, studio shot, full product visible and centered, slight front three-quarter angle, pure white seamless background with a soft natural floor shadow, soft even lighting, sharp focus, realistic materials (powder-coated steel, tempered glass, rubber gaskets), realistic proportions, 4:3 landscape, high resolution. No text, no logos, no brand names, no watermark, no people.

**Equipamentos:**
- `refrigerator-single`: *single-door vertical glass-door commercial display refrigerator, dark teal-blue powder-coated cabinet with a plain illuminated top panel, four adjustable wire shelves, interior LED lighting on, stocked with unlabeled plain glass and plastic beverage bottles and cans.*
- `refrigerator-double`: *two-door vertical glass-door commercial display refrigerator, same finish, two framed glass doors with vertical handles, shelves stocked with unlabeled beverages.*
- `refrigerator-triple`: *three-door vertical glass-door commercial display refrigerator, wide cabinet, three framed glass doors, shelves stocked with unlabeled beverages, interior LED lighting.*
- `freezer-horizontal`: *horizontal chest freezer with sliding glass lids, white or dark body, wheels at the base, seen from a front three-quarter angle, interior with unlabeled frozen products.*
- `refrigerated-counter`: *refrigerated service counter with curved front glass display, stainless-steel top, display of unlabeled prepared foods and dairy, floor level base.*
- `display-cooler`: *open-front multi-deck refrigerated display case for supermarkets, stocked with unlabeled packaged products, interior LED lighting.*
- `cooler`: *commercial beverage cooler (bar cooler) with glass door, low height, stainless-steel and dark finish, unlabeled bottles inside.*
- `post-mix`: *commercial post-mix beverage dispenser with four taps, drip tray and a plain clear cup, stainless-steel and dark finish, no logos on the taps.*
- `countertop-display`: *small countertop refrigerated display case with glass front and three shelves, unlabeled snacks and bottles.*
- `tables`: *set of two or three simple commercial restaurant tables with wooden tops and black metal legs, stacked arrangement on white background.*
- `chairs`: *set of three commercial restaurant chairs with black metal frame and wooden seat, slight perspective, white background.*

**Hero (`hero-store`)** — *wide 16:9 photograph inside a modern convenience store: a row of vertical glass-door refrigerators with unlabeled beverages, warm natural lighting, clean floor, shallow depth of field, empty space on the left third for text, no people, no readable logos or text.*

**Institucionais (`establishment-1`, `establishment-2`)** — *vertical 3:4 photographs of a small supermarket aisle / a bar interior with refrigerators and tables, natural light, no people, no readable logos or text.*

## Conferência antes de publicar

- Cada foto corresponde ao nome e à descrição do item (1, 2 e 3 portas realmente diferentes).
- Equipamento inteiro, nítido, sem cortes; sem logotipos de terceiros.
- `npm run photos` sem avisos de resolução baixa.
