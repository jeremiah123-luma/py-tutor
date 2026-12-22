# Pip, the mascot: turns the pose pictures (big PNGs with a clear background and no face) into small webp files for
# the app, and measures where the head is in each so the face can be drawn on top in code.
#   python3 scripts/art/pip.py <folder with pip-*.png>
# Writes public/pip/<pose>.webp and src/ui/pip-poses.ts. HEADS below overrides a measurement that comes out wrong.
import json, os, subprocess, sys, tempfile
from collections import deque
import numpy as np
from PIL import Image

SRC = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'public', 'pip')
HEIGHT = 560
ASPECT = 0.8  # width / height of every pose's picture
# pose -> (cx, cy, r, tilt in degrees) in 0..1 of the picture, when the measured head is off
HEADS = {'sleep': (0.548, 0.425, 0.208, 0), 'wave': (0.493, 0.25, 0.212, 0)}

def biggest(mask):
    """Only the largest connected blob: drops the specks an image model leaves around a cut-out."""
    h, w = mask.shape
    seen = np.zeros_like(mask, dtype=bool)
    best = None
    for y0, x0 in zip(*np.nonzero(mask)):
        if seen[y0, x0]:
            continue
        q = deque([(y0, x0)]); seen[y0, x0] = True; blob = [(y0, x0)]
        while q:
            y, x = q.popleft()
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < h and 0 <= xx < w and mask[yy, xx] and not seen[yy, xx]:
                    seen[yy, xx] = True; q.append((yy, xx)); blob.append((yy, xx))
        if best is None or len(blob) > len(best):
            best = blob
    keep = np.zeros_like(mask, dtype=bool)
    ys, xs = zip(*best)
    keep[list(ys), list(xs)] = True
    return keep

def head(mask):
    """The head is the wide ball at the top: its widest row, before the body narrows into the neck."""
    rows = np.nonzero(mask.any(axis=1))[0]
    top = rows[0]
    widths = mask.sum(axis=1)
    best_y, best_w = top, 0
    for y in range(top, rows[-1]):
        if widths[y] > best_w:
            best_y, best_w = y, widths[y]
        elif widths[y] < best_w * 0.72 and y - top > 20:
            break
    r = best_w / 2
    xs = np.nonzero(mask[best_y])[0]
    cx = (xs[0] + xs[-1]) / 2
    # a ball's widest row is its middle, so the top of the head gives a second reading of the radius
    cy = (best_y + top + r) / 2
    return cx, cy, r

os.makedirs(OUT, exist_ok=True)
poses = {}
for name in sorted(os.listdir(SRC)):
    if not (name.startswith('pip-') and name.endswith('.png')):
        continue
    pose = name[4:-4]
    im = Image.open(os.path.join(SRC, name)).convert('RGBA')
    a = np.array(im)
    small = np.array(im.resize((256, 256), Image.LANCZOS))[..., 3] > 60
    keep = biggest(small)
    # grow the kept blob a touch so its soft edge survives, then use it to wipe everything else
    grown = np.array(Image.fromarray((keep * 255).astype('uint8')).resize(im.size, Image.BILINEAR)) > 40
    k = Image.fromarray((grown * 255).astype('uint8'))
    from PIL import ImageFilter
    grown = np.array(k.filter(ImageFilter.MaxFilter(9))) > 0
    a[..., 3] = np.where(grown, a[..., 3], 0)
    a[a[..., 3] == 0] = 0
    clean = Image.fromarray(a)
    n = clean.size[0]
    cx, cy, r = head(a[..., 3] > 60)
    tilt = 0
    if pose in HEADS:
        cx, cy, r, tilt = (HEADS[pose][0] * n, HEADS[pose][1] * n, HEADS[pose][2] * n, HEADS[pose][3])
    # Crop to the character, then widen or heighten the box to the shape every pose shares (4 wide, 5 tall), standing
    # on the bottom edge. Pip then fills his box at any size, and a pose that lies down simply comes out smaller.
    ys, xs = np.nonzero(a[..., 3] > 20)
    pad = n * 0.015
    x0, x1, y0, y1 = xs.min() - pad, xs.max() + pad, ys.min() - pad, ys.max() + pad
    w, h = x1 - x0, y1 - y0
    if w / h < ASPECT:
        x0 -= (h * ASPECT - w) / 2; w = h * ASPECT
    else:
        y0 -= (w / ASPECT - h); h = w / ASPECT
    box = Image.new('RGBA', (int(round(w)), int(round(h))), (0, 0, 0, 0))
    box.paste(clean, (int(round(-x0)), int(round(-y0))))
    poses[pose] = {'cx': round(float(cx - x0) / h, 4), 'cy': round(float(cy - y0) / h, 4), 'r': round(float(r) / h, 4), 'tilt': tilt}
    with tempfile.NamedTemporaryFile(suffix='.png', delete=False) as t:
        box.resize((int(HEIGHT * ASPECT), HEIGHT), Image.LANCZOS).save(t.name)
    subprocess.run(['cwebp', '-quiet', '-q', '88', '-alpha_q', '95', '-m', '6', t.name, '-o', os.path.join(OUT, pose + '.webp')], check=True)
    os.unlink(t.name)
    print(pose, poses[pose], os.path.getsize(os.path.join(OUT, pose + '.webp')) // 1024, 'KB')
with open(os.path.join(ROOT, 'src', 'ui', 'pip-poses.ts'), 'w') as f:
    f.write("// Written by scripts/art/pip.py: where Pip's head is in each pose's picture (fractions of its height).\n")
    f.write('export const POSES = ' + json.dumps(poses, indent=2) + ' as const;\n')
