"""python compose.py <render-dir>: writes scenarios/out-of-range/assets/photo/ (bg*.jpg, cut-outs as webp)."""
import sys
from pathlib import Path
import random
from PIL import Image, ImageChops, ImageDraw, ImageFilter

src = Path(sys.argv[1])
out = Path(__file__).resolve().parents[3] / 'scenarios/out-of-range/assets/photo'
out.mkdir(parents=True, exist_ok=True)
W, H = 960, 660
def ramp(stops):
    """A full-frame vertical gradient through (position 0..1, value) stops."""
    col = Image.new('RGB' if isinstance(stops[0][1], tuple) else 'L', (1, H))
    for y in range(H):
        t = y / (H - 1)
        (p0, a), (p1, b) = next((s, e) for s, e in zip(stops, stops[1:]) if t <= e[0])
        k = (t - p0) / (p1 - p0)
        col.putpixel((0, y), tuple(round(i + (j - i) * k) for i, j in zip(a, b)) if isinstance(a, tuple) else round(a + (b - a) * k))
    return col.resize((W, H))


def clouds():
    rnd = random.Random(7)
    total = Image.new('L', (W, H), 0)
    for size, share in ((5, .5), (11, .27), (26, .15), (60, .08)):
        small = Image.frombytes('L', (size, size), bytes(rnd.randrange(256) for _ in range(size * size)))
        layer = small.resize((W, H), Image.BICUBIC).point(lambda v: round(v * share))
        total = ImageChops.add(total, layer)
    lo, hi = total.getextrema()
    return total.point(lambda v: max(0, min(255, round(((v - lo) / (hi - lo) - .5) * 2.4 * 255))))


sky = ramp([(0, (78, 128, 188)), (.3, (140, 172, 204)), (.66, (244, 214, 178)), (1, (244, 214, 178))])
puff = ImageChops.multiply(clouds(), ramp([(0, 160), (.7, 30), (1, 0)]))
sky = Image.composite(Image.new('RGB', (W, H), (252, 244, 232)), sky, puff).convert('RGBA')
haze = ramp([(0, 0), (.22, 0), (.72, 105), (1, 105)])
ground = Image.open(src / 'ground.png').convert('RGBA')
edge = Image.radial_gradient('L').resize((W, H)).point(lambda v: round(255 - max(0, v - 150) * .55))
vignette = Image.merge('RGB', (edge, edge, edge))
for k in range(4):
    rock = Image.open(src / f'bg{k}.png').convert('RGBA')
    hazed = Image.composite(Image.new('RGB', (W, H), (214, 190, 176)), rock.convert('RGB'), haze).convert('RGBA')
    hazed.putalpha(rock.getchannel('A'))
    im = sky.copy()
    im.alpha_composite(hazed)
    im = im.filter(ImageFilter.GaussianBlur(.8))   # a phone's depth of field: Nour stays sharp
    im.alpha_composite(ground.filter(ImageFilter.GaussianBlur(.5)))
    ImageChops.multiply(im.convert('RGB'), vignette).save(out / f'bg{k}.jpg', quality=82, optimize=True, progressive=True)
for f in sorted(src.glob('nour-*.png')) + [src / 'cairn.png']:
    Image.open(f).convert('RGBA').save(out / (f.stem + '.webp'), quality=84, method=6)
# a soft contact shadow so the cairn sits on the gravel
stones = Image.open(src / 'cairn.png').convert('RGBA')
left, _, right, bottom = stones.getchannel('A').point(lambda v: 255 if v > 128 else 0).getbbox()
shade = Image.new('L', (W, H), 0)
ImageDraw.Draw(shade).ellipse((left - 18, bottom - 16, right + 40, bottom + 12), fill=150)
shadow = Image.new('RGBA', (W, H), (40, 24, 14, 0))
shadow.putalpha(shade.filter(ImageFilter.GaussianBlur(7)))
shadow.alpha_composite(stones)
shadow.save(out / 'cairn.webp', quality=84, method=6)
total = 0
for f in sorted(out.iterdir()):
    total += f.stat().st_size
    print(f.name, f.stat().st_size // 1024, 'KB')
print('total', total // 1024, 'KB')
