#!/usr/bin/env python3
"""iOS 앱 아이콘 한 장에서 **안드로이드 런처 아이콘 일습**을 만든다.

원본은 iOS 가 쓰는 1024 짜리 한 장뿐이다. 안드로이드는 밀도마다 다른 크기를
요구하고, 8.0 부터는 **적응형 아이콘**(전경·배경 두 겹)을 따로 받는다.
그 둘을 여기서 한 번에 낸다.

**적응형을 전경·배경으로 못 가른다.** 원본은 배경까지 그려진 한 장이라
문어만 오려 낼 알파가 없다. 그래서 이렇게 짰다.

- **전경 = 원본 한 장 그대로.** 108dp 판을 꽉 채운다.
- **배경 = 원본 가장자리에서 뽑은 단색.** 전경이 불투명이라 평소엔 안
  보이지만, 런처가 시차(parallax)로 전경을 밀면 그 틈에 이 색이 선다.

적응형은 108dp 중 **가운데 72dp 만 보인다** — 바깥 18dp 는 마스크가 먹는다.
원본에서 그 창(가로 16.7~83.3%) 밖으로 나가는 건 왼쪽 아래 상어와 오른쪽 위
해파리다. 둘 다 배경 장식이고, 주인공 문어는 가로 18~83% 라 창 안에 선다 —
동그란 마스크에서 귀 끝이 1dp 남짓 스치지만 눈에 안 띈다. **잘리는 걸
감수하고 한 장을 그대로 쓰는 게, 문어를 줄여서 여백에 띄우는 것보다 낫다.**
줄이면 다른 앱들 사이에서 혼자 작아 보인다.

**모노크롬(테마 아이콘)은 안 낸다.** 실루엣 한 겹으로 뭉개면 문어인지
알아볼 수 없고, 없으면 런처가 알아서 예전 아이콘을 그대로 쓴다.

    python3 tool/make_android_icons.py

아이콘을 바꾸면 iOS 쪽 1024 를 갈아 끼우고 이걸 다시 돌리면 된다.
"""

import subprocess
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SRC = (
    REPO
    / "ios"
    / "Runner"
    / "Assets.xcassets"
    / "AppIcon.appiconset"
    / "Icon-App-1024x1024@1x.png"
)
RES = REPO / "android" / "app" / "src" / "main" / "res"

# 밀도별 배율. 옛 런처가 쓰는 아이콘은 48dp, 적응형 두 겹은 108dp 다.
DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
LEGACY_DP = 48
ADAPTIVE_DP = 108

# 배경색을 뽑을 때 보는 테두리 두께(줄인 그림 기준). 가장자리만 봐야
# 가운데 주황 문어에 색이 끌려가지 않는다.
SAMPLE = 64
BORDER = 6


def edge_color(path, tmp):
    """그림 **가장자리**의 평균색을 `#RRGGBB` 로 돌려준다.

    배경 겹은 전경이 밀렸을 때 가장자리에만 드러나므로, 그림 전체 평균이
    아니라 테두리를 본다 — 전체를 평균 내면 문어 주황이 섞여 물빛이 뜬다.
    """
    raw = Path(tmp) / "edge.raw"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(path),
         "-vf", f"scale={SAMPLE}:{SAMPLE}", "-f", "rawvideo", "-pix_fmt", "rgb24",
         str(raw)],
        check=True,
    )
    b = raw.read_bytes()
    total = [0, 0, 0]
    n = 0
    for y in range(SAMPLE):
        for x in range(SAMPLE):
            inside = BORDER <= x < SAMPLE - BORDER and BORDER <= y < SAMPLE - BORDER
            if inside:
                continue
            i = (y * SAMPLE + x) * 3
            for c in range(3):
                total[c] += b[i + c]
            n += 1
    return "#" + "".join(f"{round(v / n):02X}" for v in total)


def resize(src, dest, px):
    """긴 변 [px] 로 줄여 PNG 로 쓴다. 원본이 정사각이라 비율은 그대로다."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["sips", "-s", "format", "png", "-z", str(px), str(px),
         str(src), "--out", str(dest)],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )


def main():
    if not SRC.exists():
        raise SystemExit(f"원본이 없다: {SRC}")

    with tempfile.TemporaryDirectory() as tmp:
        background = edge_color(SRC, tmp)

    for name, scale in DENSITIES.items():
        d = RES / f"mipmap-{name}"
        resize(SRC, d / "ic_launcher.png", round(LEGACY_DP * scale))
        resize(SRC, d / "ic_launcher_foreground.png", round(ADAPTIVE_DP * scale))
        print(f"{name}: {round(LEGACY_DP * scale)} / {round(ADAPTIVE_DP * scale)}")

    xml = RES / "mipmap-anydpi-v26" / "ic_launcher.xml"
    xml.parent.mkdir(parents=True, exist_ok=True)
    xml.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<!-- tool/make_android_icons.py 가 만든다. 손으로 고치지 마라. -->\n"
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@color/ic_launcher_background" />\n'
        '    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n'
        "</adaptive-icon>\n",
        encoding="utf-8",
    )

    colors = RES / "values" / "ic_launcher_background.xml"
    colors.parent.mkdir(parents=True, exist_ok=True)
    colors.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<!-- tool/make_android_icons.py 가 원본 가장자리에서 뽑는다. -->\n"
        "<resources>\n"
        f'    <color name="ic_launcher_background">{background}</color>\n'
        "</resources>\n",
        encoding="utf-8",
    )
    print(f"배경색: {background}")


if __name__ == "__main__":
    main()
