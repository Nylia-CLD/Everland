"""Fabrique le logo Everland (lettres en tracés, aucune police à charger).
   python3 conception/logo/fabriquer.py   (pip install fonttools brotli)
   Sorties : everland-logo.svg, everland-icone.svg, game/src/ui/logo.ts, icône de game/index.html"""
import re
from pathlib import Path
from urllib.parse import quote
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ICI = Path(__file__).resolve().parent; JEU = ICI.parents[1] / 'game'
f = TTFont(JEU / 'src/ui/fonts/baloo-2-latin-800-normal.woff2'); gs = f.getGlyphSet(); cm = f.getBestCmap()
K = 150 / f['head'].unitsPerEm; BASE = 150

def lettre(c, x, k=K, base=BASE):
    p = SVGPathPen(gs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); gs[cm[ord(c)]].draw(TransformPen(p, (k, 0, 0, -k, x, base)))
    return p.getCommands(), gs[cm[ord(c)]].width * k

x, traces, tronc = 24, [], 0
for c in 'Everland':
    if c == 'l': tronc = x + 17; x += 36; continue   # le « l » est un palmier
    d, w = lettre(c, x); traces.append(d); x += w
L = round(x + 24); mots = ''.join(traces)

def palmier(x, y, s=1):
    """palmier : pied en (x, y), environ 115 de haut"""
    return (f'<g transform="translate({x:.1f} {y}) scale({s})" stroke-linejoin="round" stroke-linecap="round">'
      '<path d="M-10 0C-5-30-6-62 2-94L12-92C9-60 9-30 11 0Q0 5-10 0z" fill="#b57a48"/>'
      '<path d="M-7-22Q1-17 10-22M-5-44Q2-39 9-44M-3-66Q3-61 10-66" stroke="#8d5a31" stroke-width="3.5" fill="none"/>'
      '<path d="M7-94C-8-112-34-108-46-84C-30-94-10-96 7-94zM7-94C22-112 48-108 60-84C44-94 24-96 7-94z" fill="#57ab48"/>'
      '<path d="M7-94C-2-122-24-130-42-120C-22-116-6-108 7-94zM7-94C16-122 38-130 56-120C36-116 20-108 7-94z" fill="#7cc65c"/>'
      '<circle cx="1" cy="-90" r="6" fill="#8d5a31"/><circle cx="13" cy="-90" r="6" fill="#a56a3c"/></g>')

vague = f'M40 176Q{L*.27:.0f} 158 {L*.5:.0f} 172T{L-40} 170'
logo = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 12 {L} 180" role="img" aria-label="Everland">'
  f'<path d="{vague}" fill="none" stroke="#f6dc95" stroke-width="11" stroke-linecap="round"/>'
  f'<path d="{mots}" transform="translate(0 7)" fill="#2f86a6" stroke="#2f86a6" stroke-width="7" stroke-linejoin="round"/>'
  f'<path d="{mots}" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>'
  f'{palmier(tronc, 151, 1.1)}</svg>')

e, w = lettre('E', 0, 92 / f['head'].unitsPerEm, 0)
icone = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><clipPath id="c"><rect width="100" height="100" rx="24"/></clipPath></defs>'
  '<g clip-path="url(#c)"><path d="M0 0h100v100H0z" fill="#5cc3dc"/><path d="M0 76h100v24H0z" fill="#2f9dbb"/>'
  '<ellipse cx="50" cy="82" rx="42" ry="11" fill="#f6dc95"/>'
  f'<path d="{e}" transform="translate(8 80)" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>'
  f'{palmier(71, 82, .6)}</g></svg>')

(ICI / 'everland-logo.svg').write_text(logo, 'utf8'); (ICI / 'everland-icone.svg').write_text(icone, 'utf8')
(JEU / 'src/ui/logo.ts').write_text('// Logo Everland, fabriqué par conception/logo/fabriquer.py (ne pas modifier à la main).\n'
  f"export const LOGO = '{logo}';\n", 'utf8')
h = JEU / 'index.html'; t = h.read_text('utf8')
h.write_text(re.sub(r'<link rel="icon" href="[^"]*">', lambda _: f'<link rel="icon" href="data:image/svg+xml,{quote(icone, safe=" =:/()<>".replace("<>", ""))}">', t), 'utf8')
