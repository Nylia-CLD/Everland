"""Photo (photo.mjs) -> image de l'écran de chargement : ciel coupé, horizon fondu dans la transparence.
   python3 conception/chargement/image.py photo.png game/public/chargement/ete.webp"""
import sys
import numpy as np
from PIL import Image
a = np.array(Image.open(sys.argv[1]).convert('RGB'))[355:]
k = np.clip((np.arange(len(a)) - 8) / 80, 0, 1); k = k * k * (3 - 2 * k)
alpha = np.repeat((k * 255).astype('uint8')[:, None], a.shape[1], 1)
Image.fromarray(np.dstack([a, alpha])).save(sys.argv[2], quality=80, method=6)
