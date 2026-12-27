"""Copias rápidas de las fotos de marca (Hub, ds/velocidad.md, regla 3). Necesita Pillow. Uso: python3 tools/fotos-rapidas.py
Por cada assets/photos/<nombre>.jpeg crea assets/photos/rapidas/<nombre>-960.webp e imprime su previa de 20 px,
que se pega en FOTO_PREVIA (app/data.jsx)."""
import base64, io, os
from PIL import Image
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "photos")
os.makedirs(os.path.join(RAIZ, "rapidas"), exist_ok=True)
for n in sorted(os.listdir(RAIZ)):
    if not n.endswith(".jpeg"):
        continue
    foto = Image.open(os.path.join(RAIZ, n)).convert("RGB")
    rapida = foto.copy(); rapida.thumbnail((960, 960), Image.LANCZOS)
    rapida.save(os.path.join(RAIZ, "rapidas", n[:-5] + "-960.webp"), "WEBP", quality=74, method=6)
    previa = foto.copy(); previa.thumbnail((20, 20), Image.LANCZOS)
    b = io.BytesIO(); previa.save(b, "WEBP", quality=40, method=6)
    print('  "%s": "data:image/webp;base64,%s",' % (n[:-5], base64.b64encode(b.getvalue()).decode()))
