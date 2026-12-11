"""python compose.py <render-dir>: writes scenarios/out-of-range/assets/photo/ (bg*.jpg, cut-outs as webp)."""
import sys
from pathlib import Path
from PIL import Image

src = Path(sys.argv[1])
out = Path(__file__).resolve().parents[3] / 'scenarios/out-of-range/assets/photo'
out.mkdir(parents=True, exist_ok=True)
W, H = 960, 660
top, low = (112, 156, 200), (236, 214, 186)
column = Image.new('RGB', (1, H))
for y in range(H):
    t = min(1, y / 430)
    column.putpixel((0, y), tuple(round(a + (b - a) * t) for a, b in zip(top, low)))
sky = column.resize((W, H)).convert('RGBA')
for k in range(4):
    im = sky.copy()
    im.alpha_composite(Image.open(src / f'bg{k}.png').convert('RGBA'))
    im.convert('RGB').save(out / f'bg{k}.jpg', quality=78, optimize=True, progressive=True)
for f in sorted(src.glob('nour-*.png')) + [src / 'cairn.png']:
    Image.open(f).convert('RGBA').save(out / (f.stem + '.webp'), quality=84, method=6)
total = 0
for f in sorted(out.iterdir()):
    total += f.stat().st_size
    print(f.name, f.stat().st_size // 1024, 'KB')
print('total', total // 1024, 'KB')
