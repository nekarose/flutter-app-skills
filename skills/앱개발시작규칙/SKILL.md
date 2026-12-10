---
name: 앱개발시작규칙
description: Flutter 모바일 앱·게임을 새로 시작할 때 콘텐츠와 무관하게 처음부터 깔아야 하는 기반 규칙 — 스플래시·실행 화면, 설정창 필수 항목, 광고(배너·전면·보상형·동의·광고 제거), 전면 광고 뒤 복귀 안 되는 문제 방지, 안드로이드 사운드(포커스·SoundPool·생명주기), 저장·판 번호·원격 설정·알림·오프라인·대화상자·다국어. 새 앱을 만들 때, 출시 전에 점검할 때, 광고 뒤 멈춤·안드로이드 소리 끊김·흰 섬광 같은 제보를 받았을 때 쓴다. 덤보 점프에서 실제로 출시하며 굳은 규칙이다.
---

# 앱개발시작규칙 — 콘텐츠 빼고 처음부터 깔 것

덤보 점프·덤보 드랍을 출시하며 한 번씩 데인 자리다. **새 앱은 첫 커밋부터 이 틀로 시작한다.**

관련 스킬:
- `스플래시제작`: 아이콘과 로고 화면
- `admob-placement`: 광고 구조 상세
- `game-feel`: 감촉 값 정하기

## 0. 시작 점검표

- [ ] 스플래시·실행 화면·아이콘 (스킬 `스플래시제작`)
- [ ] 설정창 필수 줄 (§2)
- [ ] 광고: 배너 하나, 전면 규칙, 보상형, 동의, 광고 제거 (§3)
- [ ] **전면·보상형 복귀 장치** (§4)
- [ ] 사운드: 안드로이드 포커스와 되감기, 생명주기 (§5)
- [ ] 저장, 판 번호, 원격 설정, 판올림 안내 (§6)
- [ ] `showDialog` 금지 시험, arb 덧붙이기만 (§7)
- [ ] 실기기(케이블)에서 첫 실행·광고·소리 확인

## 1. 스플래시·실행 화면

스킬 `스플래시제작`을 따른다. 요점:
- **바탕색 하나를 모든 겹에 맞춘다.** 네이티브 실행 화면, 안드로이드 `windowBackground`, 홈 배경이 같은 색이어야 흰 섬광이 안 난다.
- 만든 곳 로고는 첫 실행만 1.1초, 게임 로고는 1.4초로 둔다. 로고는 0.32초 동안 떠오른다.
- 상태바는 평소 `light`로 두고, 밝은 로고 판에서만 `dark`로 바꾼다. 판이 걷히기 시작할 때 되돌린다.

## 2. 설정창 — 필수 줄

순서는 쓸모 순이다: **진동 · 효과음 · 배경음악 · 알림 받기 · 튜토리얼 다시 보기 · (이야기 다시 보기) · 통계 · 도움말과 문의 · 개인정보 처리방침 · 개인정보 선택 · 오픈소스 라이선스 · 버전 · 진행 초기화**.

| 줄 | 왜 필수인가 / 규칙 |
|---|---|
| 알림 받기 | 켜고 끄는 스위치. 밑에 알림 시각을 보여 준다. 권한이 거부됐으면 "설정에서 켜 주세요"를 띄우고 시스템 설정으로 보낸다 |
| 도움말·문의, 처리방침 | 스토어 심사 필수. URL 은 사이트(github.io)에 두고 상수(`kSupportUrl`, `kPrivacyUrl`)로 쓴다 |
| **개인정보 선택** | UMP `showPrivacyOptionsForm`. `privacyOptionsRequired` 가 참인 지역에서만 줄을 세운다(미국 주법은 상시 통로를 요구). 줄이 빠져도 자리 높이는 남긴다 |
| 오픈소스 라이선스 | `showLicensePage(applicationVersion: kAppVersion)` |
| 버전 | 누르는 줄처럼 보이지 않게 둔다. **3초 안에 7번 누르면 진단 기록**이 열린다(아래 §8) |
| 진행 초기화 | 2단 확인("모두 사라집니다" → "지우기") |
| **구매 복원** | 비소모품 결제가 있으면 필수다. 상점의 해당 상품 칸에 둔다 |
| 기록 삭제 | 온라인 기록을 올리면 본인 기록 철회 통로를 둔다(순위표 창) |

- 줄 높이 48, 터치 영역 44pt 이상. 폭 360·390·430에서 스크롤이 0인지 시험으로 지킨다.
- 언어 선택은 두지 않는다. 기기 로케일을 따른다.

## 3. 광고

**배너**
- 앱 전체에 **하나만** 둔다. `MaterialApp.builder` 로 Navigator 바깥 띠에 놓는다. 화면에 두면 화면을 옮길 때마다 다시 붙는다.
- 자리 높이는 광고가 오기 전에 예약한다(50). 판이 떠 있는 동안에는 높이를 바꾸지 않는다.
- 스플래시에서는 숨기고 홈부터 보인다. 요청은 동의가 끝나는 즉시 미리 보낸다.
- 실패하면 2·4·8·16·32·60초 간격으로 다시 시도한다. 이중 요청 가드는 `!hasAd && !loading`.
- 빈 자리에 "광고 자리" 같은 글자를 넣지 않는다.

**전면**
- 통과 3번째에 처음 띄우고, 그 뒤 5번마다 띄운다. 다시 하기는 10번마다.
- 직전 전면·보상형이 **닫힌 순간부터 2분** 간격을 둔다. 건너뛴 차례는 미루지 않는다.
- 튜토리얼은 세지도 띄우지도 않는다. 결과창 **뒤**에 띄운다(결과창 위에 띄우지 않는다).

**보상형**
- 보상은 `onUserEarnedReward` 일 때만 준다. 한 번 쓴 광고는 버리고 다음 것을 미리 받는다.
- 광고가 준비됐을 때만 버튼을 세운다.

**동의 순서**
- `MobileAds.initialize()` 가 끝난 뒤(`.then`) 설정한다. `maxAdContentRating.g` 를 쓴다.
- UMP 는 홈에서 부른다. 스플래시나 이야기 화면 위에 동의 창이 뜨면 안 된다.
- **모든 광고 요청은 동의 뒤에 보낸다.** ATT 는 UMP 가 띄운다(`NSUserTrackingUsageDescription` 필수). 거절해도 기능을 잠그지 않는다.
- 애널리틱스는 수집을 꺼 둔 채 시작하고, 동의가 끝난 뒤 켠다.

**광고 제거 결제**
- 전면만 없앤다(배너는 남긴다). 그렇다면 상품 이름도 반드시 "**전면 광고 제거**"로 짓는다. 배너가 남는데 "광고 제거"로 팔면 과장이다.

**스크린샷 모드**
- `--dart-define=APP_SCREENSHOT=true` 를 켜면 배너 띠와 애널리틱스를 통째로 끈다.

## 4. 전면·보상형 광고 뒤 복귀 장치 — 반드시

`await ad.show(); await done.future;` 처럼 닫힘 콜백만 기다리면 **영영 멈출 수 있다**. iOS 에서 광고를 눌러 App Store 나 Safari 로 갔다가 "◀ 앱"으로 돌아오면 GMA 가 닫힘을 알리지 않는 일이 있다. 그러면 판 열기, 다음 판, 이어하기가 광고 뒤에서 그대로 멈춘다.

모든 전면 화면 광고를 아래 함수 하나로 통과시킨다.

```dart
// shown 은 onAdShowedFullScreenContent 에서, done 은 닫힘·띄우기 실패 콜백에서 complete 한다.
Future<void> presentFullScreen(Future<void> Function() show, Completer<void> done,
    {required Completer<void> shown, void Function()? onGiveUp,
     Duration resumeGrace = const Duration(seconds: 2),
     Duration cap = const Duration(seconds: 90)}) async {
  void giveUp(String why) { if (done.isCompleted) return; DiagLog.add('ads: gave up — $why'); onGiveUp?.call(); if (!done.isCompleted) done.complete(); }
  DiagLog.add('ads: full-screen show');
  try { await show(); } catch (e) { giveUp('show threw $e'); return; }
  Timer? grace;
  final life = AppLifecycleListener(onResume: () { grace?.cancel(); grace = Timer(resumeGrace, () => giveUp('no dismiss after resume')); });
  final capTimer = Timer(cap, () => giveUp('cap'));
  // 터치 복귀: 광고가 실제로 뜬 뒤(shown)에 게임까지 온 터치는 광고가 이미 닫혔다는 뜻이다.
  void onPointer(PointerEvent e) { if (e is PointerDownEvent && shown.isCompleted) giveUp('touch'); }
  final router = GestureBinding.instance.pointerRouter..addGlobalRoute(onPointer);
  try { await done.future; } finally { capTimer.cancel(); grace?.cancel(); life.dispose(); router.removeGlobalRoute(onPointer); }
}
```

- **터치 복귀(덤보 드랍에서 굳음):** 전면 화면 광고가 떠 있는 동안에는 모든 터치를 광고가 가져가므로, 앱의 Flutter 화면에는 터치가 오지 않는다. 그러니 **광고를 띄운 뒤 앱 화면에 터치가 하나라도 들어오면 광고가 이미 닫힌 것**으로 보고 곧바로 `giveUp('touch')` 한다. 광고를 X 로 닫았는데 닫힘 콜백이 안 온 경우(앱을 떠나지 않아 복귀 신호도 없는 경우)를 이것이 잡는다. 사용자가 화면을 한 번 누르면 즉시 돌아온다. 구현은 위 코드처럼 `GestureBinding.instance.pointerRouter.addGlobalRoute` 로 광고를 기다리는 동안에만 전역 경로를 걸고 `finally` 에서 뗀다(덤보 드랍 `lib/interstitial_ad.dart` `guardFullScreenAd`). 앱 최상단(`MaterialApp.builder`)에 `Listener(onPointerDown: …, behavior: HitTestBehavior.translucent)` 를 두는 방법도 같다. 전면·보상형 모두 적용한다. **무장은 `onAdShowedFullScreenContent` 를 받은 뒤에** 한다. 띄우라고 부른 뒤 실제로 뜨기 전의 틈에 누른 손을 "닫혔다"로 읽으면, 광고 밑에서 게임이 돌기 시작한다.
- `onGiveUp` 에는 `ad.dispose` 를 넘긴다. 상한은 전면 60초, 보상형 90초로 둔다.
- 보상형이 중간에 포기되더라도 이미 받은 `earned` 는 그대로 돌려준다.
- 닫힘 콜백 안에 `DiagLog.add('ads: dismissed callback')` 을 넣는다. 판을 여는 쪽에도 한 줄 남긴다. 그래야 "닫힘이 안 왔다"와 "닫힘 뒤에 멈췄다"를 기록으로 가를 수 있다.
- 시험 다섯을 둔다: 정상 닫힘, 던짐, 복귀 뒤 유예, 상한, **터치(뜨기 전 터치는 무시, 뜬 뒤 터치는 바로 끝남)**. 생명주기는 `Stream` 으로 바꿔 끼울 수 있게 만든다. 터치 시험은 `tester.tapAt` 이면 전역 경로까지 닿는다.
- 결과를 서버에 올리는 일이 광고 뒤에 이어지면 그 호출에도 **시간 제한**을 건다. Firestore 쓰기는 서버 응답이 와야 끝나서, 연결이 나쁘면 광고는 닫혔는데 버튼이 계속 도는 것이 '안 돌아온다'로 보인다(덤보 드랍: 로그인 10초, 쓰기 8초 뒤엔 로컬 대기열에 든 것으로 보고 올린 것으로 친다).

## 5. 사운드 — 안드로이드에서 다섯 번 데었다

- **효과음 포커스:** 안드로이드 `AudioContextAndroid.audioFocus` 의 기본값은 `gain` 이다. 그래서 효과음이 날 때마다 BGM 이 포커스를 잃고 다시 돌아오지 않는다. **효과음에만** `AudioContext(android: AudioContextAndroid(audioFocus: AndroidAudioFocus.none))` 를 건다. **iOS 에는 걸지 않는다.** iOS 오디오 세션은 앱 전역이라 BGM 세션까지 덮어쓴다. `init()` 에서 `setAudioContext` 를 await 한 뒤에 재생한다.
- **되감기:** `lowLatency`(안드로이드에서는 SoundPool)는 `seek` 완료 통보가 없다. 안드로이드는 `stop()`, iOS 는 `seek(Duration.zero)` 로 되감는다(`rewindWithStop(platform)`).
- **순서:** `stop()` 과 `resume()` 을 나란히 쏘면 `stop` 이 스스로를 취소한다. `await stop()` 뒤에 `resume()` 을 부르고, 바깥에서는 `unawaited` 로 둔다. 가짜 플랫폼으로 부름 순서 `['stop','resume']` 을 세는 시험을 둔다.
- **예외:** 기다리지 않는 재생 호출은 전부 `try/catch` 로 삼킨다. 소리가 실패해도 게임은 계속 돈다.
- **생명주기:** `paused` 만 보지 말고 `state != resumed` 이면 음악을 멈춘다(안드로이드는 `inactive`/`hidden` 만 오는 길이 있다). `_pausedByLifecycle` 깃발로, 원래 꺼져 있던 음악을 되살리지 않는다.
- **구조:** 효과음은 소리마다 플레이어 4개 풀(미리 `setSource`, `ReleaseMode.stop`, `lowLatency`)로 둔다. BGM 은 플레이어 하나에 `loop` 이고, 같은 곡이면 다시 틀지 않는다.
- **음원 손질:** 받은 음원 앞에는 디지털 무음(280~513ms)이 있다. 코드로는 못 고치니 `scripts/prep_sound.py` 를 거친다. 원본은 `assets/sounds/src/` 에 보관하고(번들 제외), 샘플 단위로 자른다. 효과음은 16bit WAV, BGM 은 MP3.
- **확인:** 에뮬레이터의 `state:idle` 은 믿지 않는다. 실기기에서 `dumpsys media.audio_flinger` 로 확인한다.

## 6. 저장·판 번호·원격 설정

- **저장:** 키 하나에 JSON 한 덩어리로 둔다(`SharedPreferences`). 깨진 저장은 무시하고 앱을 띄운다. iOS 는 NSUserDefaults 라 iCloud 백업으로 로그인 없이 복원된다.
- **판 번호:** `kAppVersion` 과 `kAppBuild` 는 `pubspec` 의 `version` 과 짝이다. 대조하는 시험을 둔다. **스토어에 올렸다고 들은 뒤에** 다음 번호로 올린다. 같은 번호는 재업로드가 안 되니, 고칠 게 생기면 올리기 전에 같은 번호로 다시 빌드한다.
- **판올림 안내:** 사이트 저장소의 `app_version_config.json` 에 `latest_version`(+빌드), `min_supported_version`, 문구(ko/en), 스토어 URL 을 둔다. 못 읽으면 조용히 지나간다. 앱을 먼저 올리고 파일은 나중에 바꾼다.
- **원격 JSON 설정:** 켤 때 캐시를 먼저 쓴다. 받기는 기다리지 않고, 10분이 지났으면 다시 받는다. 검증에 하나라도 걸리면 통째로 버린다. 되물림은 마지막 성한 캐시, 그다음 앱에 묶인 자산 순이다. `version` 필드를 두고, 모르는 필드는 무시한다. id 는 한 번 정하면 바꾸지 않는다.
- `INTERNET` 권한은 매니페스트에 직접 적는다(광고 SDK 병합에 기대지 않는다).

## 7. 그 밖의 기반

- **대화상자:** `showDialog` 는 쓰지 않고 `showGeneralDialog` 만 쓴다. Flutter 3.44 에서 macOS 릴리스 gen_snapshot 이 죽는다. `scripts/no_show_dialog_test.dart` 를 `test/` 에 넣는다.
- **다국어:** arb 는 덧붙이기만 한다(기존 키를 고치지 않는다). 아무도 안 쓰는 키는 뺀다.
- **로컬 알림:** 첫 통과 뒤 권한 창을 한 번만 띄운다. 14일×2개를 예약하고(iOS 한도 64), `inexactAllowWhileIdle` 을 쓴다(`USE_EXACT_ALARM` 은 심사에서 걸린다). 시각은 `tz.TZDateTime` 으로 맞춘다.
- **오프라인:** 연결 상태 **그리고** HEAD 응답(3초)이 있어야 온라인으로 본다. 앱이 앞으로 오거나 연결이 바뀔 때 다시 잰다. 망이 필요한 기능만 흐리게 하고 안내 한 줄을 띄운다.
- **Firebase:** `firebase_options.dart` 를 손으로 써도 된다(plist/json 값을 옮긴다). 키가 없는 플랫폼은 예외를 받아 기능만 끄고 앱은 그대로 돈다.

## 8. 진단 기록

출시 빌드에서는 `debugPrint` 를 아무도 못 본다. `DiagLog`(마지막 N 줄을 `SharedPreferences` 에 저장)를 처음부터 두고, 설정의 버전을 7번 누르면 보이게 한다. 광고·대전·원격 설정처럼 **기기에서만 터지는 경로**에 한 줄씩 남긴다. 닉네임은 적지 않고, uid 는 앞 6자만 남긴다.
