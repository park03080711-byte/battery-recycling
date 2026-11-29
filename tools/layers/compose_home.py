"""메인 WHY NOW · ARCHIVE 그림 내보내기 — render.py가 만든 투명 렌더를 사이트용 WebP로.
why.webp: 자르지 않음(이름표 좌표 why_coords.json이 렌더 전체 기준이라). 가장자리 그림자만 부드럽게 지움.
archive.webp · ic-*.webp: 물체에 맞춰 자름.
python compose_home.py <렌더 폴더> <public/home>
"""
import sys, os, json
from PIL import Image, ImageDraw, ImageFilter

def feather(o, f=0.08):
    fw, fh = round(o.width * f), round(o.height * f)
    m = Image.new("L", o.size, 0)
    ImageDraw.Draw(m).rectangle((fw, fh, o.width - fw, o.height - fh), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(min(fw, fh) * 0.6))
    o.putalpha(Image.composite(o.getchannel("A"), Image.new("L", o.size, 0), m))
    return o


def tight(o, pad=0.04):
    b = o.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    o = o.crop(b)
    p = round(max(o.size) * pad)
    c = Image.new("RGBA", (o.width + 2 * p, o.height + 2 * p), (0, 0, 0, 0))
    c.paste(o, (p, p))
    return c


if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(dst, exist_ok=True)
    w = feather(Image.open(f"{src}/why.png").convert("RGBA"))
    w.save(f"{dst}/why.webp", "WEBP", quality=86, method=6)
    print("why", w.size, json.load(open(f"{src}/why_coords.json")), os.path.getsize(f"{dst}/why.webp") // 1024, "KB")
    a = tight(feather(Image.open(f"{src}/archive.png").convert("RGBA")))
    a.save(f"{dst}/archive.webp", "WEBP", quality=86, method=6)
    print("archive", a.size, os.path.getsize(f"{dst}/archive.webp") // 1024, "KB")
    for k in ("topics", "about", "refs", "lab"):
        i = tight(feather(Image.open(f"{src}/ic_{k}.png").convert("RGBA"), 0.06), 0.06)
        i.thumbnail((240, 240), Image.LANCZOS)
        i.save(f"{dst}/ic-{k}.webp", "WEBP", quality=88, method=6)
        print("ic", k, i.size, os.path.getsize(f"{dst}/ic-{k}.webp") // 1024, "KB")
