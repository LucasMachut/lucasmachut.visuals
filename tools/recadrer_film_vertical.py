# Version téléphone du film d'ouverture : 9:16, en suivant la personne plan par
# plan (une coupe au centre perdait les gestes). Source : videos/header_min.mp4.
#   ffmpeg -i videos/header_min.mp4 -vf fps=12 -q:v 2 <dossier>/f-%03d.jpg
#   python tools/recadrer_film_vertical.py <dossier>
# PLANS : début du plan (s), puis (instant, centre du cadre en % de la largeur).
import os, sys
from PIL import Image

PLANS = [
    (0.0,    [(0, 65.5), (1.0, 63), (2.1, 63)]),
    (2.133,  [(2.2, 59), (2.75, 58), (3.2, 58), (3.75, 56), (4.9, 53.5)]),
    (5.0,    [(5.0, 46), (6.0, 52), (7.0, 57)]),
    (7.067,  [(7.1, 60), (7.5, 57), (8.0, 59), (8.5, 56), (9.0, 54), (10.1, 52.5)]),
    (10.167, [(10.2, 55), (12.1, 64)]),
    (12.167, [(12.2, 31), (12.6, 27), (13.1, 45), (13.6, 59), (14.3, 62)]),
]
SORTIE = 'videos/header_scroll_frames_tall'
L, H = 576, 1024


def centre(t):
    pts = [p for d, p in PLANS if t >= d - .02][-1]
    if t <= pts[0][0]:
        return pts[0][1]
    for (a, x), (b, y) in zip(pts, pts[1:]):
        if t <= b:
            k = (t - a) / (b - a)
            k = k * k * (3 - 2 * k)
            return x + (y - x) * k
    return pts[-1][1]


src = sys.argv[1]
os.makedirs(SORTIE, exist_ok=True)
noms = sorted(f for f in os.listdir(src) if f.endswith('.jpg'))[:172]
for i, n in enumerate(noms):
    im = Image.open(os.path.join(src, n))
    w = im.height * 9 / 16
    x = min(max(im.width * centre(i / 12) / 100 - w / 2, 0), im.width - w)
    im.resize((L, H), Image.LANCZOS, box=(x, 0, x + w, im.height)).save(
        os.path.join(SORTIE, n.replace('.jpg', '.webp')), quality=68, method=6)
print(len(noms), 'images')
