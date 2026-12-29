"""Genera las texturas repetibles del sitio. Uso: python3 scripts/texturas.py"""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
R = np.random.default_rng(95)
N = 1024
def fractal(beta, corte=0, n=N):
    """Ruido periódico: espectro 1/f^beta por FFT, por eso repite sin costuras."""
    f = np.hypot(np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None]) * n
    f[0, 0] = 1
    a = f ** (-beta) * (f > corte)
    x = np.fft.ifft2(np.fft.fft2(R.standard_normal((n, n))) * a).real
    return (x - x.mean()) / x.std()
def normal(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k
    dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k
    v = np.dstack([-dx, -dy, np.ones_like(h)])
    return v / np.linalg.norm(v, axis=2, keepdims=True)
def u8(x): return (np.clip(x, 0, 1) * 255).astype('uint8')
def guarda(nombre, *canales, q=82):
    Image.fromarray(np.dstack([u8(c) for c in canales])).save(f'src/escena/tex/{nombre}.webp', quality=q, method=6)
def w(x, s): return gaussian_filter(x, s, mode='wrap')

# Enjarre: llana (ondas amplias) + grano de arena + poros
grano = w(R.standard_normal((N, N)), 1.1); grano /= grano.std()
llana = fractal(1.7, 3)
poros = np.clip(w(R.standard_normal((N, N)), 2.2) * 9 - 1.9, 0, 1)
h = llana * .9 + grano * .32 - poros * 1.4
n = normal(h, .42)
# RG = normal, B = mancha/altura para desgaste de la pintura
mancha = fractal(1.35, 1)
guarda('enjarre', n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, .5 + mancha * .13 + grano * .03 - poros * .16)

# Asfalto: piedra triturada (celdas) + parches
from scipy.spatial import cKDTree
p = R.random((9000, 2)) * N
pp = np.concatenate([p + [i * N, j * N] for i in (-1, 0, 1) for j in (-1, 0, 1)])
idn = np.tile(np.arange(9000), 9)
yy, xx = np.mgrid[0:N, 0:N]
d, i = cKDTree(pp).query(np.stack([yy.ravel(), xx.ravel()], 1), k=2)
borde = (d[:, 1] - d[:, 0]).reshape(N, N)
tono = R.random(9000)[idn[i[:, 0]]].reshape(N, N)
piedra = np.clip(borde / 3.5, 0, 1)
h = piedra * (.6 + tono * .6) + w(R.standard_normal((N, N)), .8) * .25
n = normal(h, 1.1)
guarda('asfalto', n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, .32 + piedra * (.1 + tono * .3) + fractal(1.6, 1) * .05, q=62)

# Pasto: hebras cortas peinadas en varias direcciones
from PIL import ImageDraw
S = 1024
im = Image.new('RGB', (S, S), (38, 48, 22)); dr = ImageDraw.Draw(im)
for k in range(52000):
    x, y = R.random(2) * S; a = R.normal(-np.pi / 2, .9); l = R.uniform(8, 24); t = k / 52000
    base = np.array([70, 92, 34]) if R.random() > .14 else np.array([128, 122, 62])
    c = tuple((base * (.45 + .75 * t) * R.uniform(.8, 1.15)).astype(int))
    for ox in (-S, 0, S):
        for oy in (-S, 0, S):
            if -30 < x + ox < S + 30 and -30 < y + oy < S + 30:
                dr.line([(x + ox, y + oy), (x + ox + np.cos(a) * l, y + oy + np.sin(a) * l)], fill=c, width=2)
im.save('src/escena/tex/pasto.webp', quality=74, method=6)

# Rama de araucaria: raquis y ramillas en espiga, con alfa
W, H = 1024, 256
im = Image.new('RGBA', (W * 2, H * 2), (46, 66, 34, 0)); dr = ImageDraw.Draw(im)
def tramo(x0, y0, x1, y1, a, c): dr.line([(x0 * 2, y0 * 2), (x1 * 2, y1 * 2)], fill=(*c, 255), width=max(2, int(a * 2)))
for lado in (-1, 1):
    for x in np.arange(20, W - 14, 7.2):
        u = x / W
        largo = 118 * (min(1, u * 3.2) ** .7) * (1 - max(0, u - .72) / .30) ** .8 * R.uniform(.82, 1.05)
        ang = np.radians(R.normal(62 - 22 * u, 4)); k = 9
        px, py = x, H / 2
        for s in range(k):
            f = s / k
            nx = px + np.cos(ang - f * .35) * largo / k; ny = py + lado * np.sin(ang - f * .35) * largo / k
            g = R.uniform(.75, 1.2) * (.72 + .5 * f)
            c = tuple(int(v * g) for v in (58, 84, 40)); tramo(px, py, nx, ny, 3.4 * (1 - f * .55), c)
            for q in (-1, 1):
                a2 = ang + q * .75; tramo(px, py, px + np.cos(a2) * 6.5, py + lado * np.sin(a2) * 6.5, 1.4, tuple(int(v * 1.12) for v in c))
            px, py = nx, ny
tramo(0, H / 2, W - 16, H / 2, 5, (74, 60, 42))
im = im.resize((W, H), Image.LANCZOS); a = np.array(im)
a[..., :3] = np.where(a[..., 3:] < 8, [52, 74, 36], a[..., :3])
Image.fromarray(a).save('src/escena/tex/rama.webp', quality=80, method=6, exact=True)

# Nubes: dos escalas de ruido fractal
a, b = fractal(1.55, 1, 512), fractal(1.25, 3, 512)
guarda('nubes', .5 + a * .17, .5 + b * .17, a * 0, q=80)
