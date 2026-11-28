#!/usr/bin/env python3
"""Gera fotografias PROVISÓRIAS por equipamento a partir da imagem do showroom (assets/photos-source/hero/hero-store.jpg).
Substitua por fotos individuais reais assim que existirem (veja docs/fotografias.md)."""
import os
from PIL import Image, ImageFilter
ROOT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'photos-source')
im = Image.open(os.path.join(ROOT, 'hero', 'hero-store.jpg')).convert('RGB')
BOXES = {  # nome do arquivo -> (x0, y0, x1, y1) na imagem do showroom
    'refrigerator-single': (36, 156, 268, 548),
    'refrigerator-double': (282, 182, 602, 524),
    'refrigerator-triple': (606, 196, 972, 520),
    'cooler': (974, 214, 1142, 538),
    'post-mix': (1138, 250, 1338, 600),
    'refrigerated-counter': (1352, 296, 1650, 566),
    'freezer-horizontal': (36, 532, 578, 926),
    'display-cooler': (598, 516, 1098, 830),
    'tables': (1172, 546, 1552, 830),
    'chairs': (1128, 566, 1366, 898),
}
out = os.path.join(ROOT, 'equipment'); os.makedirs(out, exist_ok=True)
for name, box in BOXES.items():
    c = im.crop(box)
    c = c.resize((c.width * 2, c.height * 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.4, percent=60, threshold=2))
    c.save(os.path.join(out, f'{name}.png'), optimize=True)
    print(name, c.size)
