#!/usr/bin/env python3
"""Gera fotografias PROVISÓRIAS por equipamento a partir da imagem do showroom (assets/photos-source/hero/hero-store.jpg).
Substitua por fotos individuais reais assim que existirem (veja docs/fotografias.md)."""
import os
from PIL import Image, ImageFilter
ROOT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'photos-source')
im = Image.open(os.path.join(ROOT, 'hero', 'hero-store.jpg')).convert('RGB')
BOXES = {  # nome do arquivo -> (x0, y0, x1, y1) na imagem do showroom
    # (geladeiras de 1 e 2 portas, Post-Mix, cadeira, expositor refrigerado e de balcão vêm de scripts/crop-cards.py)
    'refrigerator-triple': (606, 196, 972, 520),
    'cooler': (974, 214, 1142, 538),
    'refrigerated-counter': (598, 516, 1098, 830),
    'freezer-horizontal': (36, 532, 578, 926),
    'tables': (1172, 546, 1552, 830),
}
out = os.path.join(ROOT, 'equipment'); os.makedirs(out, exist_ok=True)
for name, box in BOXES.items():
    c = im.crop(box)
    c = c.resize((c.width * 2, c.height * 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.4, percent=60, threshold=2))
    c.save(os.path.join(out, f'{name}.png'), optimize=True)
    print(name, c.size)

# Fotos institucionais verticais (3:4) recortadas do showroom
about = os.path.join(ROOT, 'about'); os.makedirs(about, exist_ok=True)
for name, box in {'establishment-1': (560, 115, 1180, 941), 'establishment-2': (1116, 200, 1672, 941)}.items():
    c = im.crop(box); c = c.resize((c.width * 2, c.height * 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.4, percent=60, threshold=2))
    c.save(os.path.join(about, f'{name}.jpg'), quality=93, subsampling=0); print(name, c.size)
