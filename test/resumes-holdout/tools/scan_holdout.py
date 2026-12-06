"""Scanned copies of two holdout resumes (hs03, hs07): rendered at 200 DPI, tilted up to
a degree, with scanner noise and blur, saved as image-only PDFs. The answers are the
source file's. Usage: python3 scan_holdout.py DIR   (needs pdftoppm and Pillow)"""
import os
import random
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageFilter

DIR = sys.argv[1]
random.seed(11)
for src, dst in {"h03.pdf": "hs03.pdf", "h07.pdf": "hs07.pdf"}.items():
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["pdftoppm", "-r", "200", "-png", os.path.join(DIR, src), os.path.join(tmp, "p")], check=True)
        pages = []
        for n in sorted(os.listdir(tmp)):
            im = Image.open(os.path.join(tmp, n)).convert("L").rotate(random.uniform(-1, 1), fillcolor=255)
            noise = Image.effect_noise(im.size, 20).convert("L")
            im = Image.blend(im, noise, 0.07).filter(ImageFilter.GaussianBlur(0.5))
            pages.append(im.convert("RGB"))
        pages[0].save(os.path.join(DIR, dst), "PDF", resolution=200, save_all=True,
                      append_images=pages[1:], quality=75)
    shutil.copy(os.path.join(DIR, src.replace(".pdf", ".json")), os.path.join(DIR, dst.replace(".pdf", ".json")))
print("scanned copies: hs03.pdf, hs07.pdf")
