"""복습 교과서 아이콘 — 모눈 공책 위에 펼친 책과 연필."""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "icons")
os.makedirs(OUT, exist_ok=True)

BG = (63, 115, 145)      # primary
BG_DARK = (47, 90, 115)
CREAM = (250, 247, 240)
WHITE = (255, 253, 249)
LINE = (214, 226, 233)
GOLD = (217, 164, 65)
S = 4


def draw_icon(size, maskable=False):
    img = Image.new("RGBA", (size * S, size * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = size * (0.5 if maskable else 0.23)
    d.rounded_rectangle([0, 0, size * S - 1, size * S - 1], radius=r * S, fill=BG)
    # subtle grid
    grid = ImageDraw.Draw(img)
    step = size * S / 10
    for i in range(1, 10):
        grid.line([(0, step * i), (size * S, step * i)], fill=(255, 255, 255, 18), width=max(1, S))
        grid.line([(step * i, 0), (step * i, size * S)], fill=(255, 255, 255, 18), width=max(1, S))

    scale = 0.74 if maskable else 0.84
    cx, cy = size * S / 2, size * S / 2

    def pt(x, y):
        return (cx + (x - 0.5) * size * S * scale, cy + (y - 0.5) * size * S * scale)

    def box(x0, y0, x1, y1, fill, rad=0):
        a, b = pt(x0, y0)
        c, e = pt(x1, y1)
        if rad:
            d.rounded_rectangle([a, b, c, e], radius=rad * size * S * scale, fill=fill)
        else:
            d.rectangle([a, b, c, e], fill=fill)

    # open book: two pages
    left = [pt(0.10, 0.36), pt(0.48, 0.29), pt(0.48, 0.76), pt(0.13, 0.82)]
    right = [pt(0.52, 0.29), pt(0.90, 0.36), pt(0.87, 0.82), pt(0.52, 0.76)]
    d.polygon(left, fill=WHITE)
    d.polygon(right, fill=CREAM)
    d.line([pt(0.10, 0.36), pt(0.48, 0.29)], fill=LINE, width=max(2, int(size * S * .012)))
    d.line([pt(0.52, 0.29), pt(0.90, 0.36)], fill=LINE, width=max(2, int(size * S * .012)))
    # spine
    d.line([pt(0.50, 0.28), pt(0.50, 0.79)], fill=BG_DARK, width=max(3, int(size * S * .025)))

    # text lines
    lw = max(2, int(size * S * .010))
    for i, y in enumerate((0.42, 0.50, 0.58, 0.66)):
        d.line([pt(0.18, y), pt(0.42, y - 0.02)], fill=LINE, width=lw)
        d.line([pt(0.58, y - 0.02), pt(0.82, y)], fill=LINE, width=lw)

    # pencil across the right page
    pen = [pt(0.62, 0.86), pt(0.78, 0.58), pt(0.84, 0.62), pt(0.68, 0.90)]
    d.polygon(pen, fill=GOLD)
    d.polygon([pt(0.62, 0.86), pt(0.68, 0.90), pt(0.60, 0.93)], fill=(240, 232, 214))
    d.polygon([pt(0.60, 0.93), pt(0.63, 0.91), pt(0.62, 0.95)], fill=(60, 55, 48))

    # bookmark flag
    d.rounded_rectangle([pt(0.74, 0.24)[0], pt(0.74, 0.24)[1], pt(0.80, 0.40)[0], pt(0.80, 0.40)[1]],
                        radius=size * S * .008, fill=GOLD)

    return img.resize((size, size), Image.LANCZOS)


def main():
    for size, name in ((192, "icon-192.png"), (512, "icon-512.png"), (180, "apple-touch-icon.png")):
        draw_icon(size).save(os.path.join(OUT, name))
    draw_icon(512, maskable=True).save(os.path.join(OUT, "icon-maskable-512.png"))

    svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#3F7391"/>
  <path d="M8 23.5 L31 19 L31 49 L10 53 Z" fill="#FFFDF9"/>
  <path d="M33 19 L56 23.5 L54 53 L33 49 Z" fill="#FAF7F0"/>
  <path d="M32 18.5 L32 50" stroke="#2F5A73" stroke-width="2.4"/>
  <g stroke="#D6E2E9" stroke-width="1.4">
    <path d="M13 28 L27 26.4"/><path d="M13 33 L27 31.4"/><path d="M13 38 L27 36.4"/><path d="M13 43 L27 41.4"/>
    <path d="M37 26.4 L51 28"/><path d="M37 31.4 L51 33"/><path d="M37 36.4 L51 38"/><path d="M37 41.4 L51 43"/>
  </g>
  <path d="M39 56 L49 37 L54 39.5 L44 58.5 Z" fill="#D9A441"/>
  <path d="M39 56 L44 58.5 L38.6 60 Z" fill="#F0E8D6"/>
</svg>
'''
    with open(os.path.join(OUT, "favicon.svg"), "w", encoding="utf-8") as f:
        f.write(svg)


if __name__ == "__main__":
    main()
    print("icons written to", OUT)
