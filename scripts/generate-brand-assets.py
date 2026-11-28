#!/usr/bin/env python3
"""Gera os SVGs da marca e as ilustrações iniciais do catálogo (substituíveis por fotos no painel)."""
import os
OUT = os.path.join(os.path.dirname(__file__), '..', 'client', 'public', 'images')
os.makedirs(os.path.join(OUT, 'equipment'), exist_ok=True)

PET, DEEP, COPPER, WHITE, SAND = '#142C38', '#204858', '#C58B55', '#F5F5F5', '#E8E4DC'

WHITE_P = 'M210 42 L430 66 C510 76 552 120 550 175 C548 270 470 340 340 342 L275 335 L418 255 C450 235 468 205 464 178 C460 158 448 152 432 152 L160 130 Z'
COPPER_P = 'M160 207 L428 228 L282 318 C230 350 205 395 155 445 L38 450 Z'
VB = '30 35 530 420'

def symbol(main):
    return f'<path d="{WHITE_P}" fill="{main}"/><path d="{COPPER_P}" fill="{COPPER}"/>'

def w(name, content):
    with open(os.path.join(OUT, name), 'w') as f:
        f.write(content)

w('logo-symbol.svg', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VB}" role="img" aria-label="PRAX">{symbol(WHITE)}</svg>')
w('logo-symbol-dark.svg', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VB}" role="img" aria-label="PRAX">{symbol(PET)}</svg>')
w('favicon.svg', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="{PET}"/><svg x="14" y="18" width="72" height="64" viewBox="{VB}">{symbol(WHITE)}</svg></svg>')

def lockup(main, bg):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 200" role="img" aria-label="PRAX COMODATOS">'
            + (f'<rect width="720" height="200" fill="{bg}"/>' if bg else '')
            + f'<svg x="30" y="30" width="160" height="140" viewBox="{VB}">{symbol(main)}</svg>'
            f'<rect x="215" y="40" width="3" height="120" fill="{COPPER}"/>'
            f'<text x="240" y="115" font-family="Manrope, Montserrat, Arial, sans-serif" font-weight="800" font-size="92" letter-spacing="2" fill="{main}">PRAX</text>'
            f'<text x="244" y="158" font-family="Manrope, Montserrat, Arial, sans-serif" font-weight="700" font-size="30" letter-spacing="14" fill="{COPPER}">COMODATOS</text></svg>')
w('logo-on-dark.svg', lockup(WHITE, None))
w('logo-on-light.svg', lockup(PET, None))

# ---------- ilustrações dos equipamentos ----------
def svg(body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs>'
            f'<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5F5F5"/><stop offset="1" stop-color="{SAND}"/></linearGradient>'
            f'<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D5E6EC"/><stop offset="1" stop-color="#9DBBC7"/></linearGradient>'
            f'<linearGradient id="body" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{PET}"/><stop offset="1" stop-color="{DEEP}"/></linearGradient></defs>'
            f'<rect width="400" height="300" fill="url(#bg)"/><ellipse cx="200" cy="282" rx="150" ry="9" fill="#142C38" opacity=".13"/>{body}</svg>')

def bottles(x, y, ww, hh, seed=0):
    cols = [COPPER, '#F5F5F5', '#6E9AAE', '#C9A27A', '#3E6B7E']
    out, n, i = '', max(2, int(ww // 17)), 0
    gap = ww / n
    for k in range(n):
        c = cols[(k + seed) % len(cols)]
        bx = x + k * gap + 2
        out += f'<rect x="{bx:.1f}" y="{y + hh * .25:.1f}" width="{gap - 5:.1f}" height="{hh * .75:.1f}" rx="3" fill="{c}"/>'
        out += f'<rect x="{bx + (gap - 5) / 2 - 2:.1f}" y="{y:.1f}" width="4" height="{hh * .25:.1f}" fill="{c}"/>'
    return out

def fridge(doors):
    ww = {1: 120, 2: 200, 3: 280}[doors]
    x0 = 200 - ww / 2
    y0, h = 22, 255
    b = f'<rect x="{x0}" y="{y0}" width="{ww}" height="{h}" rx="8" fill="url(#body)"/>'
    b += f'<rect x="{x0 + 8}" y="{y0 + 8}" width="{ww - 16}" height="26" rx="4" fill="{PET}"/><rect x="{x0 + 8}" y="{y0 + 31}" width="{ww - 16}" height="3" fill="{COPPER}"/>'
    b += f'<text x="{200}" y="{y0 + 27}" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="16" letter-spacing="3" fill="{WHITE}">PRAX</text>'
    dw = (ww - 16 - (doors - 1) * 4) / doors
    for d in range(doors):
        dx = x0 + 8 + d * (dw + 4)
        b += f'<rect x="{dx}" y="{y0 + 40}" width="{dw}" height="{h - 54}" rx="3" fill="url(#glass)"/>'
        for s in range(4):
            sy = y0 + 52 + s * 48
            b += bottles(dx + 6, sy, dw - 12, 34, d + s)
            b += f'<rect x="{dx + 3}" y="{sy + 36}" width="{dw - 6}" height="2.5" fill="{PET}" opacity=".35"/>'
        b += f'<rect x="{dx + dw - 8}" y="{y0 + 90}" width="3" height="80" rx="1.5" fill="{WHITE}" opacity=".9"/>'
    b += f'<rect x="{x0 + 12}" y="{y0 + h}" width="16" height="6" fill="{PET}"/><rect x="{x0 + ww - 28}" y="{y0 + h}" width="16" height="6" fill="{PET}"/>'
    return svg(b)

def counter():
    b = f'<rect x="40" y="170" width="320" height="100" rx="8" fill="url(#body)"/><rect x="40" y="170" width="320" height="6" fill="{COPPER}"/>'
    b += f'<path d="M52 170 L52 120 Q52 100 80 100 L320 100 Q348 100 348 120 L348 170 Z" fill="url(#glass)" opacity=".95"/>'
    b += bottles(62, 126, 276, 38, 1) + f'<rect x="56" y="152" width="288" height="3" fill="{PET}" opacity=".3"/>'
    b += f'<text x="200" y="232" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="20" letter-spacing="4" fill="{WHITE}">PRAX</text>'
    b += f'<rect x="56" y="268" width="20" height="8" fill="{PET}"/><rect x="324" y="268" width="20" height="8" fill="{PET}"/>'
    return svg(b)

def display():
    b = f'<rect x="90" y="30" width="220" height="245" rx="6" fill="url(#body)"/><rect x="90" y="30" width="220" height="22" fill="{PET}"/><rect x="90" y="50" width="220" height="3" fill="{COPPER}"/>'
    b += f'<text x="200" y="46" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="14" letter-spacing="3" fill="{WHITE}">PRAX</text>'
    for s in range(4):
        sy = 62 + s * 52
        b += f'<rect x="98" y="{sy + 42}" width="204" height="5" fill="{COPPER}" opacity=".9"/>'
        for k in range(5):
            b += f'<rect x="{106 + k * 40}" y="{sy + 6}" width="32" height="36" rx="3" fill="{[WHITE, COPPER, "#6E9AAE", SAND, "#3E6B7E"][(k + s) % 5]}"/>'
    return svg(b)

def cooler():
    b = f'<rect x="50" y="130" width="300" height="140" rx="10" fill="url(#body)"/><rect x="50" y="130" width="300" height="8" fill="{COPPER}"/>'
    b += f'<path d="M58 130 L68 84 L332 84 L342 130 Z" fill="url(#glass)"/>'
    b += bottles(84, 94, 232, 34, 2)
    b += f'<rect x="110" y="170" width="180" height="60" rx="6" fill="{PET}" opacity=".5"/>'
    b += f'<text x="200" y="208" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="22" letter-spacing="5" fill="{WHITE}">PRAX</text>'
    b += f'<circle cx="80" cy="278" r="9" fill="{PET}"/><circle cx="320" cy="278" r="9" fill="{PET}"/>'
    return svg(b)

def postmix():
    b = f'<rect x="110" y="40" width="180" height="170" rx="10" fill="url(#body)"/><rect x="110" y="40" width="180" height="12" fill="{COPPER}"/>'
    for k in range(3):
        cx = 140 + k * 60
        b += f'<rect x="{cx - 14}" y="70" width="28" height="44" rx="5" fill="{PET}"/><circle cx="{cx}" cy="92" r="7" fill="{[COPPER, WHITE, "#6E9AAE"][k]}"/>'
        b += f'<rect x="{cx - 4}" y="114" width="8" height="30" fill="{WHITE}"/>'
    b += f'<rect x="100" y="206" width="200" height="14" rx="4" fill="{PET}"/><rect x="104" y="220" width="192" height="52" rx="8" fill="url(#body)"/>'
    b += f'<path d="M178 178 L222 178 L216 204 L184 204 Z" fill="{WHITE}" opacity=".85"/><rect x="176" y="172" width="48" height="6" rx="3" fill="{COPPER}"/>'
    b += f'<text x="200" y="252" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="16" letter-spacing="4" fill="{WHITE}">PRAX</text>'
    return svg(b)

def table():
    b = f'<rect x="60" y="120" width="280" height="22" rx="6" fill="{COPPER}"/><rect x="60" y="136" width="280" height="6" fill="#9E6B3C"/>'
    for x in (84, 306):
        b += f'<rect x="{x}" y="142" width="12" height="125" fill="url(#body)"/>'
    b += f'<rect x="84" y="196" width="234" height="7" fill="{DEEP}"/>'
    return svg(b)

def chair():
    b = f'<rect x="140" y="40" width="26" height="130" rx="6" fill="url(#body)"/><rect x="150" y="56" width="104" height="56" rx="8" fill="{DEEP}"/>'
    b += f'<rect x="130" y="150" width="150" height="26" rx="8" fill="{COPPER}"/>'
    for x in (140, 250):
        b += f'<rect x="{x}" y="176" width="12" height="96" fill="url(#body)"/>'
    return svg(b)

def freezer():
    b = f'<rect x="45" y="150" width="310" height="120" rx="10" fill="url(#body)"/><rect x="45" y="150" width="310" height="10" fill="{COPPER}"/>'
    b += f'<path d="M55 150 L66 108 L334 108 L345 150 Z" fill="url(#glass)"/><rect x="66" y="128" width="268" height="3" fill="{PET}" opacity=".3"/>'
    b += f'<rect x="170" y="182" width="60" height="6" rx="3" fill="{WHITE}" opacity=".85"/>'
    b += f'<text x="200" y="240" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="20" letter-spacing="5" fill="{WHITE}">PRAX</text>'
    b += f'<circle cx="80" cy="278" r="9" fill="{PET}"/><circle cx="320" cy="278" r="9" fill="{PET}"/>'
    return svg(b)

def countertop():
    b = f'<rect x="120" y="70" width="160" height="190" rx="8" fill="url(#body)"/><rect x="120" y="70" width="160" height="16" fill="{PET}"/><rect x="120" y="84" width="160" height="3" fill="{COPPER}"/>'
    b += f'<rect x="128" y="94" width="144" height="150" rx="4" fill="url(#glass)"/>'
    for sy in (100, 150, 198): b += bottles(134, sy, 132, 36, sy % 3) + f'<rect x="130" y="{sy + 38}" width="140" height="3" fill="{PET}" opacity=".3"/>'
    b += f'<rect x="130" y="258" width="14" height="10" fill="{PET}"/><rect x="256" y="258" width="14" height="10" fill="{PET}"/>'
    return svg(b)

for name, content in {
    'freezer-horizontal': freezer(), 'expositor-balcao': countertop(),
    'geladeira-1-porta': fridge(1), 'geladeira-2-portas': fridge(2), 'geladeira-3-portas': fridge(3),
    'balcao-refrigerado': counter(), 'expositor': display(), 'cooler': cooler(), 'post-mix': postmix(), 'mesa': table(), 'cadeira': chair(),
}.items():
    w(f'equipment/{name}.svg', content)
print('ok')
