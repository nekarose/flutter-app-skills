---
name: 앱만들기
description: 한 줄 아이디어(예: "/앱만들기 눈이 오는 산에서 소녀가 길을 찾는 게임")에서 시작해 스토어 심사 제출 직전까지 Flutter 모바일 게임·앱을 만드는 전 과정 — 준비물 점검, 기획 한 장, 개발자 계정(Apple·Google Play·AdMob) 안내, 프로젝트 생성, 플레이 가능한 게임 초안, 설정창·저장 기반, AdMob 광고(시험 광고) 배치, 아이콘·실행 화면, 개인정보처리방침·지원 페이지·app-ads.txt, 스토어 문구·스크린샷·개인정보 답변, 서명·빌드, 출시. 진행은 docs/진행.md 에 남아 다음에 이어서 한다. "앱 만들어줘", "게임 만들고 싶어", "처음부터 출시까지", "앱만들기 이어서" 같은 요청에 쓴다.
---

# 앱만들기 — 한 줄 아이디어에서 심사 제출까지

이 스킬은 **총괄표**다. 각 단계의 자세한 규칙은 같은 묶음의 다른 스킬에 있다:
`앱개발시작규칙`(기반), `admob-placement`·`광고체크스킬`(광고), `스플래시제작`(아이콘·첫 화면),
`앱이미지생성`(그림, Codex 있을 때), `앱출시스킬`(업로드·심사 제출).

## 0. 움직이는 법

- **인자가 있으면** 새 앱을 시작한다. **인자가 없거나 「이어서」면** 현재 폴더(또는 하위 폴더)의 `docs/진행.md` 를 읽고 첫 미완료 단계부터 한다.
- **묻지 말고 기본값으로 정한다.** 이름·색·규칙 같은 결정은 그럴듯한 값으로 정하고 `docs/기획.md` 의 「바꿀 수 있는 결정」에 적는다. 사용자는 끝에 한 번에 고친다.
- **멈추는 곳은 세 종류뿐이다.** 이 셋은 직접 하지 말고 할 일 목록(`docs/할일-사용자.md`)에 적은 뒤 다음 단계로 넘어간다.
  1. 돈·신원이 드는 일: 개발자 계정 가입·결제, 신원 확인
  2. 비밀번호·열쇠: 서명 열쇠 비밀번호, API 열쇠 발급
  3. 바깥으로 나가는 일: 저장소 공개·푸시, 페이지 게시, 업로드, 심사 제출
     사용자가 이 대화에서 그 일을 하라고 말했으면 한다.
- **맨 먼저 앱 폴더를 만든다.** 이름이 정해지기 전이면 임시 이름(`my_game`)으로 `mkdir <폴더> && cd <폴더> && git init -q && mkdir docs` 를 하고, 4단계의 `flutter create` 는 이 폴더 안에서 `flutter create . --project-name …` 로 한다. 그러면 1단계부터 `docs/` 에 쓰고 커밋할 수 있다.
- **단계가 끝날 때마다** `docs/진행.md` 의 그 줄을 `- [x]` 로 바꾸고, 한 줄 결과를 붙이고, git 커밋한다. 일부만 했으면 `- [~]` 로 쓰고 남은 것을 적는다.
- 한 번에 끝까지 못 가도 괜찮다. 진행표가 남아 있으면 다음 대화에서 이어 간다.

`docs/진행.md` 처음 모양:

```markdown
# <앱 이름> 진행표
아이디어: <사용자가 준 한 줄 그대로>
- [ ] 1 준비물 점검
- [ ] 2 기획 한 장
- [ ] 3 계정 안내 (사용자 할 일)
- [ ] 4 프로젝트 만들기
- [ ] 5 게임 초안 (플레이 가능)
- [ ] 6 기반: 설정창·저장·진단 기록
- [ ] 7 광고 (시험 광고)
- [ ] 8 아이콘·실행 화면
- [ ] 9 개인정보처리방침·지원 페이지·app-ads.txt
- [ ] 10 스토어 문구·스크린샷·개인정보 답변
- [ ] 11 서명·출시 빌드
- [ ] 12 업로드·심사 제출 (사용자가 말할 때)
```

## 1. 준비물 점검

차례로 돌리고, 없는 것만 설치 명령과 함께 `docs/할일-사용자.md` 에 적는다. 설치가 오래 걸리면 사용자에게 맡기고, 있는 것으로 갈 수 있는 데까지 간다.

```bash
flutter --version; which ffmpeg; flutter doctor -v 2>&1 | grep -E "^\[|✗|!" ; xcodebuild -version; java -version 2>&1 | head -1; git --version; node --version
xcrun simctl list devices available | grep -E "iPhone" | head -3
```

- Flutter 가 없으면: `brew install --cask flutter`(맥). iOS 빌드는 맥 + Xcode 가 있어야 한다. 윈도우·리눅스면 안드로이드만 간다.
- Node 는 12단계 스크립트에만 필요하다. ffmpeg 는 아이콘·스크린샷 다듬기에 쓴다(`brew install ffmpeg`). PIL 은 없어도 된다.
- 안드로이드 라이선스 미동의(`flutter doctor --android-licenses`)는 사용자가 직접 동의한다.

## 2. 기획 한 장 — `docs/기획.md`

아이디어 한 줄을 아래 표로 바꾼다. **한 손가락으로 30초 안에 규칙을 알 수 있는** 크기로 줄인다. 첫 판은 작게 낸다.

| 칸 | 정하는 법 (예: "눈이 오는 산에서 소녀가 길을 찾는 게임") |
|---|---|
| 이름 | 한국어·영어 하나씩. 스토어 검색에 겹치지 않는 두 단어 (예: 눈길 소녀 / Snowpath Girl) |
| 패키지 이름 | `com.<개발자>.<snake_name>`. **출시 뒤에는 못 바꾼다.** `com.example` 은 Play 가 업로드를 거부한다. 개발자 이름을 모르면 `com.<영문이름>games` 처럼 그럴듯하게 정하고 「바꿀 수 있는 결정」 맨 위에 적는다 |
| 핵심 한 판 | 동사 하나로 쓴다 (예: 소녀를 **좌우로 옮겨** 눈보라 속 발자국을 따라 산장까지 간다) |
| 조작 | 탭·드래그·좌우 누르기 중 하나 |
| 실패 / 성공 | 하나씩 (예: 체온 막대가 0 / 산장 도착) |
| 판 구성 | 첫 판은 10판. 판은 코드가 아니라 **표(데이터)** 로 만든다. 판마다 바뀌는 숫자 2~3개 (눈보라 세기, 길 폭, 거리) |
| 감촉 숫자 | 이동 속도, 판 길이(30~90초), 첫 판 성공률 목표(거의 100%) |
| 그림 | 바탕색 하나(실행 화면과 같은 색), 주인공 실루엣, 분위기 낱말 3개 |
| 광고 | 하단 배너 1개, 판 통과 N번마다 전면(간격은 `admob-placement` §12 의 구조, 숫자는 이 앱에 맞게), 실패 시 「광고 보고 이어하기」 보상형 |
| 언어 | 한국어 + 영어 (기기 언어를 따른다) |
| 바꿀 수 있는 결정 | 위에서 기본값으로 정한 것 목록 |

## 3. 계정 안내 — 사용자 할 일 (병렬로)

계정 확인에 며칠씩 걸리므로 **가장 먼저 사용자에게 알리고**, 기다리는 동안 4~11단계를 한다. Claude 가 대신 가입하거나 결제하지 않는다. `docs/할일-사용자.md` 에 아래를 그대로 옮긴다.

| 계정 | 비용 | 걸리는 시간 | 꼭 알 것 |
|---|---|---|---|
| Apple Developer Program (developer.apple.com/programs) | 연 $99 | 1~2일 | 개인으로 가입하면 판매자 이름이 본명으로 나온다. 회사 이름으로 내려면 D-U-N-S 번호가 필요하고 1~2주 걸린다 |
| Google Play Console (play.google.com/console) | 한 번 $25 | 신원 확인 수일 | **2023-11 이후 만든 개인 계정은 프로덕션 출시 전에 비공개 테스트를 「12명 이상이 14일 연속」 해야 한다.** 테스터 12명(지인 구글 계정)을 지금부터 모은다 |
| AdMob (admob.google.com) | 무료 | 앱 검토 수일 | 계정이 없어도 7단계는 Google 시험 광고 ID 로 끝까지 간다. 실제 광고 단위는 스토어에 올린 뒤 만든다 |
| GitHub (github.com) | 무료 | 즉시 | 개인정보처리방침·app-ads.txt 를 GitHub Pages 에 둔다 |

계정이 생긴 뒤에 할 일(12단계에서 다시 안내):
- **App Store Connect** → 앱 → 「+ 새로운 앱」. 번들 ID 는 `ios/Runner.xcodeproj/project.pbxproj` 의 `PRODUCT_BUNDLE_IDENTIFIER` 를 그대로 쓴다(flutter create 는 iOS 쪽을 camelCase 로 만든다: `com.x.snowpathGirl`). 앱 기록은 API 로 만들 수 없다.
- **Play Console** → 앱 만들기 → 첫 AAB 는 웹에서 「비공개 테스트」 트랙에 직접 올린다(그 뒤로는 API 가능).
- 업로드 자동화를 원하면 App Store Connect API 키(.p8)와 Play 서비스 계정 JSON 을 발급받는다(스킬 `앱출시스킬` §0).

## 4. 프로젝트 만들기

```bash
flutter create --org com.<개발자> --project-name <snake_name> --platforms ios,android .
flutter pub add google_mobile_ads shared_preferences url_launcher
# Xcode 26+ 는 iOS 15 미만을 못 만든다
sed -i '' 's/IPHONEOS_DEPLOYMENT_TARGET = 1[0-4]\.0;/IPHONEOS_DEPLOYMENT_TARGET = 15.0;/' ios/Runner.xcodeproj/project.pbxproj
```

- **`analysis_options.yaml` 에 `analyzer: exclude: [build/**]` 를 넣는다.** SwiftPM 이 플러그인 소스를 `build/` 에 복사해서, 빼지 않으면 analyze 가 수백 건을 낸다.
- **광고 시험 앱 ID 를 지금 넣는다**(7단계 표). `google_mobile_ads` 가 들어간 앱은 앱 ID 가 없으면 iOS 에서 켜자마자 죽는다(`GADInvalidInitializationException`).
- iOS 번들 ID 는 camelCase(`com.x.snowpathGirl`), 안드로이드는 snake(`com.x.snowpath_girl`)로 만들어진다. 둘을 같게 하고 싶으면 지금 `PRODUCT_BUNDLE_IDENTIFIER` 를 고친다. 이후 명령의 `<번들ID>` 는 iOS 쪽 값이다.
- `flutter build` 가 「Failed to build iOS app」만 내면 `-v` 를 붙여 진짜 원인을 본다.
- `pubspec.yaml` 의 `version: 1.0.0+1`. `lib/version.dart` 에 `kAppVersion`·`kAppBuild` 를 두고 pubspec 과 대조하는 시험을 둔다(`앱개발시작규칙` §6).
- 앱 표시 이름: iOS `Info.plist` 의 `CFBundleDisplayName`, 안드로이드 `android:label`(`@string/app_name` 으로 두고 `values/`·`values-ko/strings.xml`). iOS 한국어 이름은 `ios/Runner/ko.lproj/InfoPlist.strings` 에 `"CFBundleDisplayName" = "눈길 소녀";` 를 두고 Xcode 프로젝트에 ko 지역화를 더한다.
- 다국어: 첫 판은 `lib/l10n.dart` 의 Dart 표(`{'ko': {...}, 'en': {...}}`) 하나로 충분하다. 문구가 많아지면 gen-l10n(arb)으로 옮긴다.
- 폴더: `lib/game/`(규칙·판 데이터·그리기), `lib/screens/`(홈·게임·설정), `lib/ads/`, `lib/services/`(저장·진단 기록).

## 5. 게임 초안 — 플레이 가능해야 끝

- **엔진 없이 시작한다:** `Ticker` 로 도는 루프 하나 + `CustomPainter` 하나. 물리·충돌이 많은 게임만 `flame` 을 쓴다.
- **규칙과 그리기를 나눈다.** `lib/game/world.dart` 는 `update(double dt)` 만 있는 순수 Dart 라서 위젯 없이 시험할 수 있다. 판 데이터는 `lib/game/levels.dart` 의 const 표로 둔다.
- 그림은 처음에 **도형과 색**으로 그린다(눈송이 = 흰 원 입자, 소녀 = 빨간 망토 실루엣). 그림은 8단계에서, Codex 가 있으면 `앱이미지생성` 으로 바꾼다. 도형만으로도 분위기(바탕 그라데이션, 입자, 그림자)를 낸다.
- 화면 흐름: 홈(시작·설정) → 게임 → 결과(다시·다음) → 홈. 진행(깬 판)은 저장한다.
- 감촉: 입력은 즉시 반응한다(보간은 그리기에서만). 실패는 0.5초 안에 알 수 있게 한다. 첫 판은 거의 질 수 없게 만든다.
- **시험(최소):** 판 데이터가 모두 유효한지, `world` 를 dt 로 N초 돌리면 성공·실패가 나는지, 홈 → 게임 위젯 시험.
- **확인:** `flutter analyze` 0건, `flutter test` 통과. 시뮬레이터에서 실제로 띄워 스크린샷을 남긴다:

```bash
flutter build ios --simulator --debug
# 남이 쓰는 켜진 시뮬레이터를 건드리지 않게 이 앱 전용 기기를 만든다 (6.9" = 스토어 필수 크기)
RT=$(xcrun simctl list runtimes | grep -oE "com.apple.CoreSimulator.SimRuntime.iOS-[0-9-]+" | sort -V | tail -1)
DT=$(xcrun simctl list devicetypes | grep -oE "com.apple.CoreSimulator.SimDeviceType.iPhone-[0-9]+-Pro-Max" | sort -V | tail -1)
UDID=$(xcrun simctl create "<앱이름> shots" "$DT" "$RT"); xcrun simctl boot $UDID
xcrun simctl install $UDID build/ios/iphonesimulator/Runner.app
xcrun simctl launch $UDID <번들ID>; sleep 6; xcrun simctl io $UDID screenshot docs/shot_home.png
# 끝나면: xcrun simctl shutdown $UDID && xcrun simctl delete $UDID
```

스크린샷을 직접 열어 보고, 빈 화면이나 오류 화면이면 고친다.
- **터치 없이 화면을 옮기는 디버그 진입점**을 처음부터 둔다. 스크린샷·확인에 계속 쓴다:
  `--dart-define=START_LEVEL=8`(그 판으로 바로), `--dart-define=AUTOPILOT=true`(스스로 플레이해 결과까지), `--dart-define=OPEN=settings`.
  `bool.fromEnvironment` 는 **`true` 만** 참으로 읽는다(`=1` 은 거짓). 숫자·이름은 `int/String.fromEnvironment`.
  `--dart-define` 은 빌드에 박히니 진입점마다 다시 빌드해 설치한다.

## 6. 기반 — `앱개발시작규칙` 을 따른다

이 앱에 필요한 것만 깐다. 첫 판에 꼭 넣는 것:
- 설정창: 효과음·배경음악(소리가 있으면)·진동, 개인정보처리방침, 개인정보 선택(UMP), 오픈소스 라이선스, 버전, 진행 초기화
- 저장(키 하나에 JSON), `DiagLog`, `showDialog` 금지 시험
- 알림·Firebase·원격 설정·순위표는 **첫 판에 넣지 않는다.** 출시 뒤 필요할 때 넣는다.
- 「개인정보 선택」 줄은 필요 없는 지역에서 **줄을 아예 빼도 된다**(자리 높이를 남기는 규칙은 화면이 흔들리는 걸 막는 것이라, 스크린샷 모드에서는 뺀다).

## 7. 광고 — `admob-placement` 를 따른다

- **시험 광고 ID 로 끝까지 연결한다.** 실제 ID 는 AdMob 앱 검토가 끝난 뒤 바꾸고, 그전 빌드는 `REAL_ADS` 잠금으로 실제 광고가 절대 나가지 않게 한다.
- Google 공개 시험 ID:

| | Android | iOS |
|---|---|---|
| 앱 ID | `ca-app-pub-3940256099942544~3347511713` | `ca-app-pub-3940256099942544~1458002511` |
| 배너(적응형) | `ca-app-pub-3940256099942544/9214589741` | `ca-app-pub-3940256099942544/2435281174` |
| 전면 | `ca-app-pub-3940256099942544/1033173712` | `ca-app-pub-3940256099942544/4411468910` |
| 보상형 | `ca-app-pub-3940256099942544/5224354917` | `ca-app-pub-3940256099942544/1712485313` |

- 앱 ID 자리: 안드로이드 `AndroidManifest.xml` `<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" …>`, iOS `Info.plist` `GADApplicationIdentifier`, 그리고 `NSUserTrackingUsageDescription`, `SKAdNetworkItems`.
- 배너는 앱에 하나만, 전면·보상형은 복귀 장치(`앱개발시작규칙` §4)를 거친다. 끝나면 `광고체크스킬` 로 점검한다.
- **주기 숫자는 스킬마다 앱이 달라 값이 다르다**(덤보 점프 2분, 덤보 드랍 3분·유예 없음). 첫 앱 기본값: 첫 3판은 전면 없음, 그 뒤 5판마다, 닫힌 뒤 2분. 「바꿀 수 있는 결정」에 적는다.
- 판 하나에 광고가 두 번 뜨지 않는지, 첫 3판엔 전면이 없는지 시험으로 지킨다.
- 시뮬레이터에선 동의(UMP) 창이 먼저 뜬다. 배너가 그려지는지 보려면 동의 창을 눌러 닫아야 한다(사람이 하거나, 시뮬레이터를 누를 수 있는 도구가 있을 때).

## 8. 아이콘·실행 화면 — `스플래시제작` 을 따른다

- 바탕색 하나를 실행 화면·홈·아이콘 배경에 맞춘다.
- 그림 도구가 없으면 아이콘을 코드로 만든다: `스플래시제작` 의 「Codex 가 없을 때 아이콘」(`dart:ui` 로 1024 PNG). 바탕색 + 주인공 실루엣 하나 + 큰 형태 하나. 글자는 넣지 않는다.
- 스튜디오 로고 스플래시는 첫 앱에선 넣지 않는다. 「네이티브 실행 화면 → 홈」 두 겹, 바탕색만 맞춘다.
- iOS 크기별·안드로이드 적응형은 `스플래시제작/scripts/make_android_icons.py` 와 `sips` 로 만든다. `flutter_launcher_icons` 패키지를 써도 된다.

## 9. 개인정보처리방침·지원 페이지·app-ads.txt

두 스토어와 AdMob 이 모두 요구한다. `site/` 폴더에 만든다:

- `site/privacy.html`: 앱 이름, 개발자 이름, 연락 이메일, 수집하는 것(앱이 직접 모으는 것 없음, 기기 안 저장만), **제3자: Google AdMob**(광고 식별자·대략적 위치·기기 정보·앱 사용 상호작용, 링크 https://policies.google.com/privacy), 동의 철회(설정 → 개인정보 선택), 아동(13세 미만 대상 아님), 시행일. 한국어 + 영어.
- `site/support.html`: 문의 이메일, 자주 묻는 질문 3개.
- `site/app-ads.txt`: `google.com, pub-<게시자ID>, DIRECT, f08c47fec0942fa0` — 게시자 ID 는 AdMob 계정이 생긴 뒤 넣는다.
- **게시 위치:** GitHub Pages. 처리방침·지원은 `https://<github사용자>.github.io/<앱저장소>/privacy.html` 처럼 어디든 되지만, **app-ads.txt 는 도메인 맨 위**(`https://<github사용자>.github.io/app-ads.txt`)에 있어야 하므로 `<github사용자>.github.io` 저장소에 둔다. 스토어의 마케팅(개발자) 웹사이트도 그 도메인으로 적는다.
- 이메일·개발자 이름을 모르면 `<이메일>` 자리표시로 두고 할 일에 적는다. 저장소를 만들고 푸시하는 것은 사용자가 말했을 때만 한다.
- 앱 상수: `kPrivacyUrl`, `kSupportUrl` 를 설정창에 연결한다.

## 10. 스토어 문구·스크린샷·개인정보 답변 — `store/`

- `store/listing.md`: 언어별로 쓴다. 각 항목은 글자 수 한도를 지킨다.

| 항목 | App Store | Google Play |
|---|---|---|
| 이름 | 30자 | 30자 |
| 부제·짧은 설명 | 부제 30자 | 짧은 설명 80자 |
| 설명 | 4000자 | 4000자 |
| 키워드 | 100자, 쉼표로 구분 | 없음 |
| 기타 | 프로모션 텍스트 170자 | 없음 |

  첫 줄에 「무엇을 하는 게임인지」를 쓴다. 과장(최고·1위)과 상자 문자는 쓰지 않는다.
- 스크린샷: `--dart-define=APP_SCREENSHOT=true` 로 띄워 찍는다. **이 모드에선 배너뿐 아니라 광고 SDK 초기화·UMP·ATT 를 통째로 끈다**(안 끄면 동의 창이 첫 화면을 덮는다). 화면 이동은 5단계의 진입점(`START_LEVEL`, `AUTOPILOT`, `OPEN`)으로 한다. 홈, 게임 중 2장, 결과, 설정이면 충분하다.
  - App Store: iPhone 6.9"(1320×2868) 필수.
  - Play: 2장 이상, **긴 변이 짧은 변의 2배 이하**여야 한다 — 6.9" 캡처(2.17:1)는 그대로 못 쓰니 `ffmpeg -i in.png -vf "crop=1320:2640,scale=1080:2160" out.png` 처럼 자른다. 그래픽 이미지 1024×500, 아이콘 512.
- `store/privacy-answers.md`: 아래 초안을 만든다. **AdMob 공식 공개 안내를 다시 확인**한다: Play 는 https://developers.google.com/admob/android/privacy/play-data-disclosure , iOS 는 https://developers.google.com/admob/ios/privacy/data-disclosure .
  - Play 데이터 보안: 수집·공유=예, 항목=대략적 위치, 앱 상호작용, 비정상 종료 로그·진단, 기기 또는 기타 ID, 목적=광고·분석·사기 방지, 전송 중 암호화=예, 삭제 요청 방법=없음(계정 없음). 광고 ID 사용=예(광고).
  - App Store 개인정보 라벨: 제3자 광고 — 기기 ID, 제품 상호작용, 광고 데이터, 대략적 위치, 진단. 「추적에 사용」=기기 ID(ATT 를 쓰므로).
  - 연령 등급: **광고=예**(아니면 iOS 자동 검사에서 거절), 폭력·도박 등은 앱대로. Play 타깃층은 13세 이상으로 두고 아동 대상이 아님을 밝힌다(가족 정책을 피한다).

## 11. 서명·출시 빌드

- 안드로이드 업로드 열쇠는 **사용자가 직접 만든다**(비밀번호를 입력해야 한다). 할 일에 명령을 적는다:
  `keytool -genkey -v -keystore ~/keys/<snake_name>-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload`
  그다음 `android/key.properties`(storePassword·keyPassword·keyAlias·storeFile)를 만든다. `android/.gitignore` 에 이미 `key.properties`·`*.jks` 가 들어 있는지 확인한다(flutter create 가 넣어 둔다). `android/app/build.gradle(.kts)` 의 release 서명이 이 파일을 읽게 고친다(파일이 없으면 debug 서명으로 빌드되게 해서 개발이 막히지 않게 한다).
- iOS: Xcode 의 Runner → Signing & Capabilities 에서 팀을 고른다(자동 서명). 계정이 없으면 이 단계는 할 일로 남긴다.
- 빌드:

```bash
flutter build appbundle --release      # build/app/outputs/bundle/release/app-release.aab
flutter build ipa --release            # build/ios/ipa/*.ipa (팀 설정 뒤)
# 실제 광고 단위를 넣은 뒤의 스토어 빌드만:
flutter build appbundle --release --dart-define=REAL_ADS=true
```

- `key.properties` 가 없으면 debug 서명으로 빌드된다 — 이 AAB 는 Play 에 못 올린다(크기·빌드 확인용).
- 빌드 전 마지막 점검: `flutter analyze`, `flutter test`, `광고체크스킬`, 버전 번호, `REAL_ADS` 상태(실제 광고 단위를 넣었으면 출시 빌드에서만 켠다).

## 12. 업로드·심사 제출 — 사용자가 말할 때

스킬 `앱출시스킬` 을 따른다. 첫 출시에만 다른 점:
- App Store Connect 에 앱 기록이 있어야 한다(3단계). 첫 버전은 웹에서 연령 등급·개인정보 라벨·가격(무료)·카테고리·처리방침 URL·지원 URL·스크린샷을 채운다. 그다음 업로드하고, `asc.mjs attach` → `submit` 을 한다.
- Play: 첫 AAB 는 웹에서 「비공개 테스트」에 올리고 테스터 12명을 넣는다. **14일 뒤** 프로덕션 신청을 한다. 그동안 `play.mjs` 로 같은 트랙을 갱신한다. 앱 콘텐츠(처리방침·광고 포함·데이터 보안·타깃층·콘텐츠 등급) 칸을 모두 채워야 출시할 수 있다.
- 스토어에 올라간 뒤 AdMob 에 앱을 스토어와 연결하고, 실제 광고 단위를 만들어 넣고, app-ads.txt 의 게시자 ID 를 채운다.

## 13. 끝낼 때 보고

한 화면으로:
- 진행표에서 끝난 단계와 남은 단계
- 시뮬레이터 스크린샷 경로
- `docs/할일-사용자.md` 의 미완료 항목(계정·열쇠·이메일·게시)
- 「바꿀 수 있는 결정」 목록 — 사용자가 고치라고 하면 그 부분만 다시 한다
