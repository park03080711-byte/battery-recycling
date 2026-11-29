"""하위 페이지 머리 배너 내보내기 — render.py가 만든 sv_* 투명 렌더를 물체에 맞춰 잘라 높이 400px WebP로.
남색 머리 띠(SubVisual art) 오른쪽 아래에 얹힘. '주제 한눈에'의 public/topics/banner.webp와 같은 높이.
python compose_sub.py <렌더 폴더> <public/sub>
"""
import sys, os
from PIL import Image
from compose_home import feather, tight

src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
for name, out in (("sv_about", "about"), ("sv_refs", "references"), ("sv_404", "404")):
    o = tight(feather(Image.open(f"{src}/{name}.png").convert("RGBA")), 0.03)
    o = o.resize((round(o.width * 400 / o.height), 400), Image.LANCZOS)
    o.save(f"{dst}/{out}.webp", "WEBP", quality=86, method=6)
    print(out, o.size, os.path.getsize(f"{dst}/{out}.webp") // 1024, "KB")
