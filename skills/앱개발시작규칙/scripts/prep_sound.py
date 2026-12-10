#!/usr/bin/env python3
"""효과음 자산을 게임에 쓸 수 있는 형태로 다듬는다.

새 음원을 받으면 **반드시 이걸 통과시킨다.** 받은 파일을 그대로 쓰면
앞쪽 무음이 그대로 입력 지연으로 들린다 — 실제로 처음 받은 두 파일에
각각 280ms·513ms 의 완전한 디지털 무음이 들어 있었고, 코드를 아무리
고쳐도 그만큼 늦게 나는 걸 못 고쳤다.

하는 일:

1. 원본을 `assets/sounds/src/` 에 보존한다. **Flutter 의 자산 디렉터리
   선언은 하위 폴더를 포함하지 않으므로**(pubspec 의 `assets/sounds/`)
   원본은 저장소에만 남고 앱 번들에는 안 들어간다.
2. 앞쪽 무음을 **샘플 단위로** 잘라 낸다. `ffmpeg -ss` 는 MP3 프레임
   경계(약 26ms)로 스냅해서 30ms 가 남는다 — 그래서 통째로 디코딩한
   뒤 직접 자른다.
3. WAV(16bit PCM)로 내보낸다. MP3 는 디코더 지연이 따로 붙고 매 재생마다
   디코딩이 든다. 짧은 효과음을 연달아 트는 데는 PCM 이 맞다.

**배경음악은 `--music` 으로 넣는다.** 앞 무음을 자르는 건 같지만, 그
뒤가 다르다 — 3분짜리를 WAV 로 두면 30MB 가 넘고, 배경음악은 짧은 소리를
연달아 트는 게 아니라 디코더 지연이 문제가 안 된다. 그래서 MP3 로 다시
인코딩해 `assets/sounds/bgm/` 에 넣는다.

쓰는 법:

    python3 tool/prep_sound.py <받은 효과음…>
    python3 tool/prep_sound.py --music <이름> <받은 음원>   # 배경음악
    python3 tool/prep_sound.py --music --seconds 45 <이름> <음원>  # 앞 45초만
    python3 tool/prep_sound.py --music --normalize <이름> <음원>  # 뒤 무음·크기까지

의존성은 `ffmpeg` 하나뿐이다(파이썬은 표준 라이브러리만 쓴다).
"""

import json
import shutil
import struct
import subprocess
import sys
import wave
from pathlib import Path

SR = 44100
CHANNELS = 2

# 무음으로 볼 진폭. 16bit 기준이라 32 는 약 0.1% 다. 조용한 어택을 자르지
# 않도록 넉넉히 낮게 잡았다 — 실제 파일들은 정확히 0 이었다.
SILENCE_LEVEL = 32

# 배경음악 비트레이트. 원본 257kbps 를 그대로 넣으면 6.3MB 다 — 128 이면
# 절반 아래로 떨어지고 배경으로 깔리는 음악에서 차이를 못 느낀다.
MUSIC_BITRATE_K = 128

# 잘라 낸 자리에서 파형이 뚝 시작하면 클릭이 난다. 이만큼만 남긴다.
HEAD_MARGIN_S = 0.002

# **배경음악의 크기를 맞추는 기준**. 구간을 넘을 때 곡이 바뀌는데 곡마다
# 크기가 다르면 한 곡이 갑자기 작게(또는 크게) 들린다. 받은 다섯 곡이
# −10.8 ~ −14.1 LUFS 로 3.3dB 벌어져 있었다. 기준은 이미 싣고 있는 홈 곡
# (−11.1)과 옛 1구간 곡(−11.8)의 사이다. **선형 이득만 준다**(`linear=true`) —
# 곡의 셈여림은 안 건드리고 통째로 올리거나 내린다.
MUSIC_LUFS = -11.5
MUSIC_TRUE_PEAK = -1.0

# 뒤 무음도 자른다(`--normalize` 로 통째로 쓸 때). 반복 재생이라 끝에 남은
# 0.2~0.8초가 한 바퀴마다 끊김으로 들린다. 앞과 같은 여유만 남긴다.
TAIL_MARGIN_S = 0.002

# `--seconds` 로 길이를 자를 때 양끝에 거는 페이드.
#
# **배경음악은 반복 재생이다**(`Bgm` 의 `ReleaseMode.loop`). 곡 한가운데를
# 그냥 끊어 두면 한 바퀴 돌 때마다 그 이음매에서 딸깍거린다. 끝을 길게
# 내리고 앞을 짧게 올리면 이음매가 클릭이 아니라 완만한 물결이 된다 —
# 이어 붙인 티는 나지만 소리로 튀지는 않는다.
FADE_IN_S = 0.5
FADE_OUT_S = 2.5

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "sounds"
SRC_DIR = OUT_DIR / "src"
BGM_DIR = OUT_DIR / "bgm"


def decode(path: Path) -> bytes:
    """통째로 s16le 스테레오 PCM 으로. seek 을 안 쓰는 게 요점이다."""
    return subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path),
         "-ac", str(CHANNELS), "-ar", str(SR), "-f", "s16le", "-"],
        capture_output=True, check=True).stdout


def first_audible_frame(pcm: bytes) -> int:
    n = len(pcm) // 2
    vals = struct.unpack(f"<{n}h", pcm[:n * 2])
    for i in range(n // CHANNELS):
        if any(abs(vals[CHANNELS * i + c]) > SILENCE_LEVEL for c in range(CHANNELS)):
            return i
    return 0


def prep(path: Path) -> None:
    if not path.exists():
        sys.exit(f"없는 파일: {path}")

    SRC_DIR.mkdir(parents=True, exist_ok=True)
    kept = SRC_DIR / path.name
    if path.resolve() != kept.resolve():
        shutil.copy2(path, kept)

    pcm = decode(kept)
    total = len(pcm) // (2 * CHANNELS)
    onset = first_audible_frame(pcm)
    start = max(0, onset - int(SR * HEAD_MARGIN_S))

    # **길이를 자르는 이유는 쓰이는 시간이 짧아서다.** 인트로 한 장면은
    # 빠르면 6초에 지나간다 — 3분짜리를 통째로 싣는 건 듣지도 않을 소리를
    # 앱에 넣는 것이다. 자를 때만 페이드를 걸고, 통째로 쓸 때는 원본
    # 파형을 안 건드린다.
    end = total
    if seconds is not None:
        end = min(total, start + int(SR * seconds))

    out = OUT_DIR / f"{path.stem}.wav"
    with wave.open(str(out), "wb") as w:
        w.setnchannels(CHANNELS)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm[start * 2 * CHANNELS:])

    trimmed = total - start
    print(f"{path.name}")
    print(f"  앞 무음  {onset / SR * 1000:7.1f} ms  제거")
    print(f"  길이     {total / SR * 1000:7.0f} ms → {trimmed / SR * 1000:.0f} ms")
    print(f"  →        {out.relative_to(ROOT)}")
    print(f"  원본     {kept.relative_to(ROOT)} (번들 제외)")


def fade(pcm: bytes) -> bytes:
    """양끝에 페이드를 건다. 반복 재생의 이음매를 눕히는 것이 목적이다."""
    n = len(pcm) // (2 * CHANNELS)
    buf = bytearray(pcm)
    fi = min(int(SR * FADE_IN_S), n // 2)
    fo = min(int(SR * FADE_OUT_S), n // 2)
    for i in range(fi):
        g = i / fi
        for c in range(CHANNELS):
            o = (i * CHANNELS + c) * 2
            v = struct.unpack_from("<h", buf, o)[0]
            struct.pack_into("<h", buf, o, int(v * g))
    for i in range(fo):
        g = i / fo
        j = n - 1 - i
        for c in range(CHANNELS):
            o = (j * CHANNELS + c) * 2
            v = struct.unpack_from("<h", buf, o)[0]
            struct.pack_into("<h", buf, o, int(v * g))
    return bytes(buf)


def last_audible_frame(pcm: bytes) -> int:
    """마지막으로 들리는 프레임(뒤에서부터 찾는다)."""
    frames = len(pcm) // (2 * CHANNELS)
    for i in range(frames - 1, -1, -1):
        for c in range(CHANNELS):
            v = struct.unpack_from("<h", pcm, (i * CHANNELS + c) * 2)[0]
            if abs(v) > SILENCE_LEVEL:
                return i
    return 0


def loudness_filter(pcm: bytes) -> str:
    """[MUSIC_LUFS] 로 맞추는 `loudnorm` 두 번째 패스 필터."""
    probe = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats",
         "-f", "s16le", "-ar", str(SR), "-ac", str(CHANNELS), "-i", "-",
         "-af", f"loudnorm=I={MUSIC_LUFS}:TP={MUSIC_TRUE_PEAK}:LRA=20:"
         "print_format=json", "-f", "null", "-"],
        input=pcm, capture_output=True, check=True)
    text = probe.stderr.decode("utf-8", "ignore")
    m = json.loads(text[text.rindex("{"):text.rindex("}") + 1])
    return (f"loudnorm=I={MUSIC_LUFS}:TP={MUSIC_TRUE_PEAK}:LRA=20:"
            f"measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
            f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:"
            f"offset={m['target_offset']}:linear=true")


def prep_music(name: str, path: Path, seconds: float | None = None,
               normalize: bool = False) -> None:
    """배경음악. 앞 무음만 자르고 **MP3 로 다시 인코딩**한다.

    WAV 로 두지 않는 이유는 크기다 — 3분 17초면 33MB 가 넘는다. 배경음악은
    한 번 걸어 두고 반복만 하므로 디코더 지연이 문제가 안 된다.

    **앞 무음은 여기서도 자른다.** 반복 재생이라 그 무음이 한 바퀴마다
    끊김으로 들린다. 받은 파일에는 220ms 가 있었다.
    """
    if not path.exists():
        sys.exit(f"없는 파일: {path}")

    SRC_DIR.mkdir(parents=True, exist_ok=True)
    kept = SRC_DIR / path.name
    if path.resolve() != kept.resolve():
        shutil.copy2(path, kept)

    pcm = decode(kept)
    total = len(pcm) // (2 * CHANNELS)
    onset = first_audible_frame(pcm)
    start = max(0, onset - int(SR * HEAD_MARGIN_S))

    # **길이를 자르는 이유는 쓰이는 시간이 짧아서다.** 인트로 한 장면은
    # 빠르면 6초에 지나간다 — 3분짜리를 통째로 싣는 건 듣지도 않을 소리를
    # 앱에 넣는 것이다. 자를 때만 페이드를 걸고, 통째로 쓸 때는 원본
    # 파형을 한 샘플도 안 건드린다.
    end = total
    if seconds is not None:
        end = min(total, start + int(SR * seconds))
    elif normalize:
        # 통째로 쓰는 곡의 뒤 무음. 반복 이음매가 끊기지 않게.
        end = min(total, last_audible_frame(pcm) + 1 + int(SR * TAIL_MARGIN_S))

    BGM_DIR.mkdir(parents=True, exist_ok=True)
    out = BGM_DIR / f"{name}.mp3"
    body = (fade(pcm[start * 2 * CHANNELS:end * 2 * CHANNELS])
            if seconds is not None and end < total
            else pcm[start * 2 * CHANNELS:end * 2 * CHANNELS])
    level = ["-af", loudness_filter(body), "-ar", str(SR)] if normalize else []
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y",
         "-f", "s16le", "-ar", str(SR), "-ac", str(CHANNELS), "-i", "-",
         *level,
         "-c:a", "libmp3lame", "-b:a", f"{MUSIC_BITRATE_K}k", str(out)],
        input=body, check=True)

    print(f"{path.name}")
    print(f"  앞 무음  {onset / SR * 1000:7.1f} ms  제거")
    cut = "" if end == total else f"  (원본 {(total - start) / SR:.0f} s 에서 자름)"
    print(f"  길이     {(end - start) / SR:.1f} s{cut}")
    print(f"  →        {out.relative_to(ROOT)}  "
          f"({out.stat().st_size / 1e6:.1f} MB, {MUSIC_BITRATE_K}kbps)")
    print(f"  원본     {kept.relative_to(ROOT)} (번들 제외)")


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    if shutil.which("ffmpeg") is None:
        sys.exit("ffmpeg 가 없다. `brew install ffmpeg`")
    if sys.argv[1] == "--music":
        args = sys.argv[2:]
        seconds = None
        normalize = False
        if "--normalize" in args:
            normalize = True
            args.remove("--normalize")
        if "--seconds" in args:
            i = args.index("--seconds")
            seconds = float(args[i + 1])
            del args[i:i + 2]
        if len(args) != 2:
            sys.exit("python3 tool/prep_sound.py --music [--seconds N] "
                     "[--normalize] <이름> <음원>")
        prep_music(args[0], Path(args[1]), seconds, normalize)
        return
    for arg in sys.argv[1:]:
        prep(Path(arg))


if __name__ == "__main__":
    main()
