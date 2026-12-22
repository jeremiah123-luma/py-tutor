"""The light part of a flame, worked out from the flame's own outline so it always follows it.
Each point of the outline pushes the light part inwards, a little more towards the tips. Prints two paths for src/pip/props.ts."""
import re
import numpy as np

OUT = 'M0,-122 C46,-76 54,-42 36,-14 C24,8 -22,8 -34,-16 C-46,-42 -30,-62 -20,-78 C-14,-68 -10,-62 -8,-60 C2,-80 4,-100 0,-122 Z'
n = [float(v) for v in re.findall(r'-?\d+(?:\.\d+)?', OUT)]
p, edge = np.array(n[:2]), []
for i in range(2, len(n), 6):
    a, b, c = (np.array(n[i + k:i + k + 2]) for k in (0, 2, 4))
    t = np.linspace(0, 1, 400, endpoint=False)[:, None]
    edge.append((1 - t) ** 3 * p + 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3 * c)
    p = c
edge = np.concatenate(edge)
STEP = 0.2
xs, ys = np.arange(-50, 60, STEP), np.arange(-126, 10, STEP)
X, Y = np.meshgrid(xs, ys)


def inner(low, high):
    """How far inside the pushed-in edge every point of a fine grid is; the light part is where that is above 0."""
    near = np.full(X.shape, 1e9)
    for x, y in edge[::3]:
        near = np.minimum(near, np.hypot(X - x, Y - y) - (low + (high - low) * np.clip(-y / 122, 0, 1)))
    inside = np.zeros(X.shape, bool)
    q = np.roll(edge, -1, 0)
    for (x1, y1), (x2, y2) in zip(edge, q):
        hit = (y1 > Y) != (y2 > Y)
        if hit.any():
            inside ^= hit & (X < (x2 - x1) * (Y - y1) / ((y2 - y1) or 1e-9) + x1)
    return np.where(inside, near, -1.0)


def path(f):
    import cv2
    big = cv2.GaussianBlur(f.astype(np.float32), (0, 0), 1.2 / STEP)  # softens the notch and the tips a touch
    c = max(cv2.findContours((big > 0).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len)[:, 0]
    pts = np.stack([xs[c[:, 0]], ys[c[:, 1]]], 1)
    k = 9  # smooth away the grid's steps
    pts = np.mean([np.roll(pts, s, 0) for s in range(-k, k + 1)], 0)
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[pts, pts[:1]], axis=0).T))]
    m = 44
    at = np.linspace(0, d[-1], m, endpoint=False)
    q = np.stack([np.interp(at, d, np.r_[pts[:, i], pts[:1, i]]) for i in (0, 1)], 1)
    s = f'M{q[0][0]:.1f},{q[0][1]:.1f}'
    for i in range(m):
        a, b, c2, e = q[i - 1], q[i], q[(i + 1) % m], q[(i + 2) % m]
        u, v = b + (c2 - a) / 6, c2 - (e - b) / 6
        s += f' C{u[0]:.1f},{u[1]:.1f} {v[0]:.1f},{v[1]:.1f} {c2[0]:.1f},{c2[1]:.1f}'
    return s + ' Z'


if __name__ == '__main__':
    print('ROOMY', path(inner(8.5, 12)))
    print('CORE', path(inner(15, 17)))
