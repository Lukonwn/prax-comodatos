#!/usr/bin/env python3
"""Recorta só o equipamento dos 'cartões' de catálogo em assets/photos-source/cards (cada cartão traz título e logo
escritos na imagem, 370 px de largura). Provisório: substitua por fotos individuais em alta resolução (docs/fotografias.md)."""
import os
from PIL import Image, ImageFilter
ROOT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'photos-source')
CARDS = {  # cartão -> (arquivo final, caixa do equipamento no cartão)
    'geladeira-expositora-1-porta': ('refrigerator-single', (180, 5, 345, 327)),
    'geladeira-expositora-2-portas': ('refrigerator-double', (135, 25, 370, 315)),
    'post-mix': ('post-mix', (180, 20, 355, 322)),
    'cadeira-comercial': ('chairs', (205, 0, 370, 300)),
    'expositor-refrigerado': ('display-cooler', (150, 40, 370, 310)),
    'expositor-de-balcao': ('countertop-display', (118, 60, 370, 290)),
    'cadeira-empilhavel': ('stackable-chair', (165, 0, 360, 305)),
}
out = os.path.join(ROOT, 'equipment'); os.makedirs(out, exist_ok=True)
for card, (name, box) in CARDS.items():
    c = Image.open(os.path.join(ROOT, 'cards', f'{card}.png')).convert('RGB').crop(box)
    c = c.resize((c.width * 3, c.height * 3), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.6, percent=70, threshold=2))
    c.save(os.path.join(out, f'{name}.png'), optimize=True)
    print(name, c.size)
