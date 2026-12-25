"""Capas de exemplo originais, desenhadas por código. Saem em src/assets."""
import math, random, numpy as np, cairocffi as c
from PIL import Image, ImageFilter
W, H = 900, 1200
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
def grad(stops):
    ys = [s[0]*H for s in stops]
    return np.stack([np.interp(Y[:, 0], ys, [s[1][k] for s in stops]) for k in range(3)], -1)[:, None, :].repeat(W, 1).astype(np.float32)
def glow(im, x, y, r, col, k=1.0, p=2.0):
    d = np.clip(1-np.hypot(X-x, Y-y)/r, 0, 1)**p*k
    im += d[..., None]*np.array(col, np.float32)
def layer(draw, blur=0):
    s = c.ImageSurface(c.FORMAT_ARGB32, W, H); g = c.Context(s); draw(g)
    a = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4)[..., [2, 1, 0, 3]].copy()
    i = Image.fromarray(a, 'RGBA')
    return np.asarray(i.filter(ImageFilter.GaussianBlur(blur)) if blur else i).astype(np.float32)
def over(im, l): im *= 1-l[..., 3:]/255; im += l[..., :3]
def plus(im, l, k=1): im += l[..., :3]*k
def save(im, n):
    rng = np.random.default_rng(3); im = im + rng.normal(0, 3.2, (H, W, 1))
    i = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)); i.save(f'src/assets/{n}.jpg', quality=82)
    i.resize((9, 12), Image.BOX).resize((72, 96), Image.BICUBIC).filter(ImageFilter.GaussianBlur(5)).save(f'src/assets/{n}-soft.jpg', quality=80)
def person(g, x, y, s, arms, rnd):
    g.arc(x, y, s*.5, 0, 7); g.fill()
    g.move_to(x-s*1.05, y+s*6); g.curve_to(x-s*1.15, y+s*.9, x-s*.5, y+s*.65, x, y+s*.6); g.curve_to(x+s*.5, y+s*.65, x+s*1.15, y+s*.9, x+s*1.05, y+s*6); g.fill()
    g.set_line_cap(1); g.set_line_join(1); g.set_line_width(s*.3)
    for k in arms:
        g.move_to(x+k*s*.8, y+s*1.2); g.line_to(x+k*s*(1.15+rnd.random()*.2), y-s*.2); g.line_to(x+k*s*(.75+rnd.random()*.5), y-s*(1.5+rnd.random()*.6)); g.stroke()
def congresso():
    r = random.Random(5); im = grad([(0, (30, 6, 40)), (.35, (110, 14, 70)), (.62, (220, 60, 50)), (.75, (90, 14, 40)), (1, (16, 4, 14))])
    glow(im, 450, 640, 560, (255, 150, 70), .95, 2.2); glow(im, 450, 660, 230, (255, 225, 170), .9, 1.6)
    def beams(g):
        for k, (x, col) in enumerate([(90, (1, .35, .5)), (260, (1, .55, .25)), (450, (1, .85, .6)), (640, (1, .5, .25)), (810, (.9, .3, .7))]):
            for t in (-.32, .1, .42):
                a = t+(450-x)/1500; L = 900; w = .055; p = c.LinearGradient(x, 0, x+math.sin(a)*L, L)
                p.add_color_stop_rgba(0, *col, .55); p.add_color_stop_rgba(1, *col, 0); g.set_source(p)
                g.move_to(x, -10); g.line_to(x+math.sin(a-w)*L, math.cos(a-w)*L); g.line_to(x+math.sin(a+w)*L, math.cos(a+w)*L); g.close_path(); g.fill()
    plus(im, layer(beams, 7), .62)
    for x in (90, 260, 450, 640, 810): glow(im, x, 4, 90, (255, 220, 190), 1.1, 2.4)
    for row, (y, s, col) in enumerate([(700, 26, (.42, .08, .14)), (760, 38, (.2, .03, .09)), (850, 60, (.05, .01, .035))]):
        def crowd(g):
            g.set_source_rgb(*col); x = -20
            while x < W+40:
                person(g, x, y+r.uniform(-s*.5, s*.5), s, r.choice([(), (1,), (-1, 1), (-1,), (-1, 1)]), r); x += s*r.uniform(1.5, 2.1)
        over(im, layer(crowd, [2.2, 1, .4][row]))
    save(im, 'congresso')
def virada():
    r = random.Random(11); im = grad([(0, (5, 8, 34)), (.45, (22, 26, 88)), (.68, (130, 74, 110)), (.76, (240, 150, 90)), (.8, (40, 22, 50)), (1, (6, 5, 18))])
    def burst(cx, cy, R, col, n):
        def d(g):
            for i in range(n):
                a = i/n*2*math.pi+r.random()*.1; q = R*r.uniform(.72, 1); g.set_line_width(r.uniform(1.6, 3.4)); g.set_line_cap(1)
                x, y = cx+math.cos(a)*q, cy+math.sin(a)*q+q*.12; p = c.LinearGradient(cx, cy, x, y); p.add_color_stop_rgba(0, *col, 0); p.add_color_stop_rgba(.35, *col, .35); p.add_color_stop_rgba(1, 1, .95, .8, 1)
                g.set_source(p); g.move_to(cx+math.cos(a)*q*.12, cy+math.sin(a)*q*.12); g.curve_to(cx+math.cos(a)*q*.5, cy+math.sin(a)*q*.5, x, y-q*.06, x, y); g.stroke(); g.set_source_rgba(1, .95, .82, 1); g.arc(x, y, r.uniform(1.5, 3.6), 0, 7); g.fill()
        l = layer(d); plus(im, l); plus(im, layer(d, 14), 1.3); glow(im, cx, cy, R*1.5, tuple(v*150 for v in col), .55, 2)
    burst(470, 300, 270, (1, .72, .3), 74); burst(160, 180, 140, (1, .4, .35), 46); burst(770, 470, 150, (.55, .7, 1), 48); burst(735, 130, 100, (1, .85, .5), 36)
    def hill(g):
        g.set_source_rgb(.045, .03, .09); g.move_to(0, 905); g.curve_to(250, 850, 600, 850, 900, 915); g.line_to(900, 1200); g.line_to(0, 1200); g.fill()
        for x, s, a in [(270, 27, (-1, 1)), (335, 30, (1,)), (405, 24, ()), (462, 31, (-1, 1)), (528, 28, (-1,)), (590, 26, (-1, 1)), (648, 29, (1,))]: person(g, x, 790+abs(x-460)*.05, s, a, r)
    over(im, layer(hill, .5)); save(im, 'virada')
def acampamento():
    r = random.Random(2); im = grad([(0, (8, 58, 72)), (.3, (26, 120, 124)), (.52, (250, 176, 112)), (.62, (255, 214, 160)), (1, (30, 40, 40))]); glow(im, 600, 560, 420, (255, 190, 120), .8, 2); glow(im, 600, 560, 90, (255, 250, 220), 1.6, .7)
    for k, (y, amp, col) in enumerate([(610, 120, (.55, .5, .46)), (690, 130, (.25, .4, .42)), (780, 110, (.09, .25, .28))]):
        pts = [(x, y-amp*(.5*math.sin(x/170+k*2.1)+.35*math.sin(x/71+k)+.15*math.sin(x/23+k*3))) for x in range(0, W+6, 6)]
        def m(g): g.set_source_rgb(*col); g.move_to(0, H); [g.line_to(*p) for p in pts]; g.line_to(W, H); g.fill()
        over(im, layer(m, [2, 1, .5][k])); glow(im, 600, y+30, 500, (255, 170, 110), [.35, .2, .08][k], 2)
    def pines(g):
        g.set_source_rgb(.02, .1, .12); g.rectangle(0, 930, W, 300); g.fill()
        for i in range(34):
            x = r.uniform(-20, W+20); h = r.uniform(120, 290)*(.55+abs(x-450)/620); b = 950
            for j in range(6): w = h*.24*(1-j/6.6); y = b-h*j/6.6; g.move_to(x-w, y); g.line_to(x, y-h*.3); g.line_to(x+w, y); g.fill()
    over(im, layer(pines, .5)); glow(im, 440, 905, 260, (255, 150, 60), .9, 1.8)
    def tent(g):
        p = c.LinearGradient(0, 800, 0, 940); p.add_color_stop_rgb(0, 1, .62, .25); p.add_color_stop_rgb(1, 1, .88, .55); g.set_source(p); g.move_to(330, 940); g.line_to(440, 800); g.line_to(550, 940); g.fill(); g.set_source_rgb(.35, .1, .05); g.move_to(412, 940); g.line_to(440, 838); g.line_to(468, 940); g.fill(); g.set_source_rgba(.6, .22, .08, .6); g.move_to(440, 800); g.line_to(550, 940); g.line_to(520, 940); g.fill()
    over(im, layer(tent, .4)); save(im, 'acampamento')
def vigilia():
    r = random.Random(8); im = grad([(0, (4, 14, 16)), (.5, (10, 34, 34)), (.8, (46, 34, 18)), (1, (12, 9, 6))])
    for _ in range(46): x, y, q = r.uniform(0, W), r.uniform(120, 720), r.uniform(16, 60); d = np.hypot(X-x, Y-y); im += (np.clip((q-d)/3, 0, 1)*r.uniform(.1, .42))[..., None]*np.array([255, r.uniform(140, 200), 80], np.float32)
    for x, y, s in sorted([(120, 800, .8), (770, 790, .85), (270, 760, 1.1), (640, 750, 1.15), (450, 690, 1.55)], key=lambda v: v[2]):
        glow(im, x, y, 420*s, (255, 150, 50), .5, 2.4); w = 34*s
        def cd(g):
            p = c.LinearGradient(0, y+40*s, 0, y+430*s); p.add_color_stop_rgb(0, 1, .86, .6); p.add_color_stop_rgb(.25, .85, .52, .28); p.add_color_stop_rgb(1, .16, .1, .07); g.set_source(p); g.rectangle(x-w, y+44*s, 2*w, 900); g.fill(); g.set_source_rgb(1, .93, .74); g.save(); g.translate(x, y+44*s); g.scale(1, .24); g.arc(0, 0, w, 0, 7); g.restore(); g.fill(); g.set_source_rgb(.15, .06, .02); g.set_line_width(3*s); g.move_to(x, y+44*s); g.line_to(x, y+18*s); g.stroke()
        over(im, layer(cd, .5))
        def fl(g):
            for k, col in ((1, (1, .55, .12, .9)), (.68, (1, .85, .45, 1)), (.36, (1, 1, .9, 1))):
                h = 84*s*k; q = 19*s*k; b = y+26*s; g.set_source_rgba(*col); g.move_to(x, b-h); g.curve_to(x+q*1.1, b-h*.5, x+q, b, x, b); g.curve_to(x-q, b, x-q*1.1, b-h*.5, x, b-h); g.fill()
        plus(im, layer(fl, 9*s), .8); over(im, layer(fl, 1.4))
    save(im, 'vigilia')
for f in (congresso, virada, acampamento, vigilia): f()
