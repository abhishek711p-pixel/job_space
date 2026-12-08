"""Makes scanned copies of some resumes in resumes-varied: each page is rendered to an
image, tilted slightly, given scanner noise, and saved as an image-only PDF, so the
text can only be read by OCR. The answers are the same as the source file's.

Usage: python3 scan_copies.py DIR    (needs pdftoppm and Pillow)
"""
import os
import random
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageFilter

DIR = sys.argv[1]
SOURCES = {"v02.pdf": "s02.pdf", "v04.pdf": "s04.pdf", "v10.pdf": "s10.pdf", "v12.pdf": "s12.pdf"}
random.seed(7)

for src, dst in SOURCES.items():
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["pdftoppm", "-r", "150", "-png", os.path.join(DIR, src),
                        os.path.join(tmp, "page")], check=True)
        pages = []
        for name in sorted(os.listdir(tmp)):
            img = Image.open(os.path.join(tmp, name)).convert("L")
            img = img.rotate(random.uniform(-0.8, 0.8), expand=False, fillcolor=255)
            noise = Image.effect_noise(img.size, 18).convert("L")
            img = Image.blend(img, noise, 0.08).filter(ImageFilter.GaussianBlur(0.4))
            pages.append(img.convert("RGB"))
        out = os.path.join(DIR, dst)
        pages[0].save(out, "PDF", resolution=150, save_all=True, append_images=pages[1:], quality=80)
    shutil.copy(os.path.join(DIR, src.replace(".pdf", ".json")), os.path.join(DIR, dst.replace(".pdf", ".json")))

print("scanned copies:", ", ".join(SOURCES.values()))
