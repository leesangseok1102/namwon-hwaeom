"""브랜드 이미지(OG 1200x630, 파비콘)를 생성한다.

실제 마을 사진이 확보되기 전까지 쓰는 일러스트 버전이다.
사진이 준비되면 같은 레이아웃의 배경만 사진으로 바꾸면 된다.

    python3 scripts/make-brand-assets.py

결과물:
    src/app/opengraph-image.jpg  1200x630 (카톡·SNS 공유 미리보기)
    src/app/icon.png              512x512 (파비콘)
    src/app/apple-icon.png        180x180 (홈화면 추가 아이콘)
"""

from __future__ import annotations

import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "src" / "app"

SERIF = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf"
SANS = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"

FOREST_TOP = (31, 58, 46)
FOREST_BOTTOM = (16, 27, 21)
CREAM = (242, 233, 218)
CLAY = (196, 137, 92)


def gradient(width: int, height: int, top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    image = Image.new("RGB", (1, height))
    draw = ImageDraw.Draw(image)
    for y in range(height):
        t = y / max(1, height - 1)
        draw.point(
            (0, y),
            tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3)),
        )
    return image.resize((width, height))


def ridge(width: int, height: int, base: float, amplitude: float, color: tuple[int, int, int], seed: int) -> Image.Image:
    """산 능선 한 겹을 그려 RGBA 레이어로 돌려준다."""
    layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    rnd = random.Random(seed)
    points: list[tuple[float, float]] = []
    step = width / 9
    y = height * base
    for i in range(10):
        points.append((i * step, y))
        y += rnd.uniform(-amplitude, amplitude)
        y = min(max(y, height * (base - 0.16)), height * (base + 0.16))
    points.append((width, height))
    points.append((0, height))
    draw.polygon(points, fill=color)
    return layer


def draw_house(draw: ImageDraw.ImageDraw, x: float, y: float, size: float, color: tuple[int, int, int, int]) -> None:
    """봉명로 여행 로고와 같은 집 모양."""
    draw.polygon(
        [(x, y + size * 0.42), (x + size * 0.5, y), (x + size, y + size * 0.42),
         (x + size, y + size), (x + size * 0.63, y + size), (x + size * 0.63, y + size * 0.62),
         (x + size * 0.37, y + size * 0.62), (x + size * 0.37, y + size), (x, y + size)],
        fill=color,
    )


def make_og() -> Image.Image:
    """마을 사진(public/images/stays)이 있으면 사진 위에 제목을 얹고, 없으면 일러스트를 쓴다."""
    photo = ROOT / "public" / "images" / "stays" / "goradei-1.jpg"
    width, height = 1200, 630
    if photo.exists():
        base = Image.open(photo).convert("RGB")
        # 1200x630 으로 크롭
        ratio = max(width / base.width, height / base.height)
        base = base.resize((round(base.width * ratio), round(base.height * ratio)), Image.LANCZOS)
        left = (base.width - width) // 2
        top = (base.height - height) // 2
        base = base.crop((left, top, left + width, top + height)).convert("RGBA")

        # 왼쪽·아래를 어둡게 해 글자가 읽히게 한다
        shade = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        sdraw = ImageDraw.Draw(shade)
        for x in range(width):
            alpha = int(200 * max(0.0, 1 - x / (width * 0.78)))
            sdraw.line([(x, 0), (x, height)], fill=(12, 20, 16, alpha))
        base = Image.alpha_composite(base, shade)

        draw = ImageDraw.Draw(base)
        draw.rectangle((80, 96, 88, 300), fill=CLAY + (255,))
        title_font = ImageFont.truetype(SERIF, 104)
        sub_font = ImageFont.truetype(SANS, 34)
        tag_font = ImageFont.truetype(SANS, 24)
        draw.text((116, 92), "봉명로 여행", font=title_font, fill=CREAM)
        draw.text((120, 232), "강원 횡성 청일면 봉명리 · 해발 350m 산촌 마을", font=sub_font, fill=(242, 233, 218, 235))
        draw.text((120, 288), "마당 있는 마을 숙소 · 캠핑 · 글램핑", font=sub_font, fill=(242, 233, 218, 200))
        draw.text((80, 566), "BONGMYEONG · HOENGSEONG", font=tag_font, fill=CREAM)
        note = "참고 사진 · 정식 오픈 시 실사 교체"
        note_width = draw.textlength(note, font=tag_font)
        draw.text((width - 80 - note_width, 566), note, font=tag_font, fill=(242, 233, 218, 210))
        return base.convert("RGB")

    return make_og_illustration()


def make_og_illustration() -> Image.Image:
    width, height = 1200, 630
    base = gradient(width, height, FOREST_TOP, FOREST_BOTTOM).convert("RGBA")

    # 달(해) — 사진이 없을 때 화면을 채우는 유일한 밝은 요소
    glow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    gdraw.ellipse((880, 70, 1080, 270), fill=(242, 233, 218, 60))
    gdraw.ellipse((915, 105, 1045, 235), fill=(242, 233, 218, 235))
    base = Image.alpha_composite(base, glow)

    base = Image.alpha_composite(base, ridge(width, height, 0.66, 26, (76, 107, 78, 210), 11))
    base = Image.alpha_composite(base, ridge(width, height, 0.78, 18, (44, 66, 50, 235), 23))

    # 마을 집들
    houses = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    hdraw = ImageDraw.Draw(houses)
    for x, y, size in [(660, 424, 96), (786, 452, 68), (878, 468, 48)]:
        draw_house(hdraw, x, y, size, (12, 20, 16, 240))
    base = Image.alpha_composite(base, houses)

    base = Image.alpha_composite(base, ridge(width, height, 0.94, 10, (10, 17, 13, 255), 5))

    draw = ImageDraw.Draw(base)
    # 좌측 세로 액센트
    draw.rectangle((80, 96, 88, 300), fill=CLAY + (255,))

    title_font = ImageFont.truetype(SERIF, 104)
    sub_font = ImageFont.truetype(SANS, 34)
    small_font = ImageFont.truetype(SANS, 26)
    tag_font = ImageFont.truetype(SANS, 24)

    draw.text((116, 92), "봉명로 여행", font=title_font, fill=CREAM)
    draw.text((120, 232), "강원 횡성 청일면 봉명리 · 해발 350m 산촌 마을", font=sub_font, fill=(242, 233, 218, 225))
    draw.text((120, 288), "마을 숙소 · 독채 · 캠핑 · 글램핑을 한곳에서", font=sub_font, fill=(242, 233, 218, 190))

    # 하단 띠
    draw.rectangle((0, 540, width, 630), fill=(242, 233, 218, 255))
    draw.text((80, 566), "BONGMYEONG · HOENGSEONG", font=tag_font, fill=(31, 58, 46))

    note = "2027 정식 운영 준비 · 시범 안내"
    note_width = draw.textlength(note, font=small_font)
    draw.text((width - 80 - note_width, 566), note, font=small_font, fill=(90, 110, 95))

    return base.convert("RGB")


def make_icon(size: int) -> Image.Image:
    image = gradient(size, size, FOREST_TOP, FOREST_BOTTOM).convert("RGBA")
    draw = ImageDraw.Draw(image)
    glyph = size * 0.56
    x = (size - glyph) / 2
    y = (size - glyph) / 2
    draw_house(draw, x, y, glyph, CREAM + (255,))
    return image.convert("RGB")


def main() -> None:
    og = make_og()
    og.save(APP / "opengraph-image.jpg", quality=86, optimize=True, progressive=True)
    make_icon(512).save(APP / "icon.png", optimize=True)
    make_icon(180).save(APP / "apple-icon.png", optimize=True)
    for name in ("opengraph-image.jpg", "icon.png", "apple-icon.png"):
        print(name, (APP / name).stat().st_size, "bytes")


if __name__ == "__main__":
    main()
