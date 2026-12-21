#!/usr/bin/env python3
"""Injecte animations/anim_outils.js dans les 2 HTML du jeu (juste après la ligne <!DOCTYPE html>).

Relançable sans risque : le bloc entre les marqueurs <!--anim-outils--> est remplacé,
jamais dupliqué. Le reste du HTML n'est pas touché, donc ça ne gêne pas les autres
modifications faites directement dans le code compilé. Le bloc est placé tout en haut,
sur ses propres lignes, pour ne jamais entrer en conflit (git) avec les retouches du
code du jeu, qui sont tout en bas. Le script attend tout seul que le jeu soit prêt.

Usage : python3 animations/injecter.py [fichier.html ...]
(sans argument : les 2 HTML à la racine du dépôt)
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JS = (Path(__file__).resolve().parent / "anim_outils.js").read_text(encoding="utf-8")
DEB, FIN = "<!--anim-outils:debut-->", "<!--anim-outils:fin-->"
BLOC = f"{DEB}\n<script>\n{JS}\n</script>\n{FIN}\n"

fichiers = [Path(a) for a in sys.argv[1:]] or [ROOT / "Petite Ile a Deux - jeu.html", ROOT / "Petite Ile a Deux - TEST.html"]
for f in fichiers:
    s = f.read_text(encoding="utf-8")
    if DEB in s:
        s = re.sub(re.escape(DEB) + r".*?" + re.escape(FIN) + r"\n?", lambda m: BLOC, s, flags=re.S)
    else:
        if not s.startswith("<!DOCTYPE html>\n"):
            sys.exit(f"<!DOCTYPE html> introuvable en tête de {f}")
        i = len("<!DOCTYPE html>\n")
        s = s[:i] + BLOC + s[i:]
    f.write_text(s, encoding="utf-8")
    print("ok :", f.name)
