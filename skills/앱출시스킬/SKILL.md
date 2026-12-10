---
name: 앱출시스킬
description: Flutter 앱의 출시 전 과정을 처음부터 끝까지 한다 — 출시 노트(4개 언어) 작성, 양 스토어 빌드, IPA·AAB 업로드, App Store 버전 만들기·빌드 연결·심사 제출, Play 프로덕션 출시·등록정보 숫자 고치기, 심사 중인 버전 거둬들이고 다시 내기, 승인 뒤 앱 내 업데이트 안내 JSON 올리기와 확인. "출시 준비하자", "양 스토어 올리자", "심사 제출해줘", "다시 올리자", "심사 완료됐어 json 올리자" 같은 요청에 쓴다. 덤보 드랍 1.16.5~1.17.1(2026-10)에서 굳은 방식이다.
---

# 앱출시스킬 — 노트부터 업데이트 안내까지

덤보 드랍을 1.16.5부터 2.10.0까지 이 방식으로 냈다.
스크립트는 `scripts/`에 있다. 앱마다 환경변수로 앱을 고르고, **새 앱도 복사하지 않고 그대로 쓴다.**

## 0. 허락과 금지

- **버전을 올리려면 사용자의 말이 있어야 한다.** `pubspec.yaml`의 `version:`과 what's-new 버전은 사용자가 정한다.
  같은 번호는 다시 올릴 수 없다. 고칠 게 생기면 올리기 전에 같은 번호로 다시 빌드한다.
- **업로드와 심사 제출은 바깥으로 나가는 행동이다.** 사용자가 출시를 말했을 때만 한다.
  심사 제출까지 맡긴다는 말이 있으면 제출까지 끝낸다.
- 열쇠는 경로만 쓴다. **열쇠 파일을 열거나 출력하지 않는다.** 값은 환경변수로 준다(셸 설정에 한 번 적어 둔다).
  - App Store Connect API 열쇠(App Store Connect → 사용자 및 액세스 → 통합 → 팀 키):
    `ASC_KEY_ID`, `ASC_ISSUER_ID`, 열쇠 파일은 `~/.appstoreconnect/private_keys/AuthKey_<ASC_KEY_ID>.p8`.
    팀 열쇠라 팀의 모든 앱에 쓴다.
  - Google Play: 서비스 계정 JSON 경로를 `PLAY_KEY` 로 준다(예: `~/.play/service-account.json`).
    Play Console 사용자 권한에 그 앱이 있어야 한다.

## 앱 표

| 앱 | 저장소 | `ASC_APP` | `PLAY_PKG` | 업데이트 안내 JSON |
|---|---|---|---|---|
| (예) 내 앱 | `~/project/my_app` | `1234567890` | `com.example.my_app` | `<github 사용자>/<사이트 저장소>`의 `app_version_config.json` |

자기 앱으로 이 표를 채운다. 
표에 없는 앱이면 저장소에서 찾는다. App Store 앱 ID는 `id\d{10}`로, Play 패키지는 `applicationId`로 grep 한다.

```bash
S=~/.claude/skills/앱출시스킬/scripts
ASC_APP=1234567890 node $S/asc.mjs state 1.17.1        # 버전 상태
PLAY_PKG=com.example.my_app node $S/play.mjs check   # 등록정보 길이와 모든 트랙(읽기만)
```

## 1. 출시 노트 — `store/release_notes_<버전>.md`

- 앞선 판의 파일을 본떠 쓴다. 들어갈 것:
  - 한국어(ko-KR), 영어(en-US), 일본어(ja-JP), 번체(zh-TW) 각각 bullet 2~3줄
  - 같은 날 고칠 스토어 설명 숫자. 예: 「270세트 · 450스테이지 → 300세트 · 500스테이지」
  - 맨 아래에 업데이트 안내 JSON 초안(§6)
- 글자 수 한도는 Play 언어당 500자, App Store 4000자다.
- **App Store는 `──`(U+2500) 같은 상자 문자와 이모지를 거부한다.** 줄표가 필요하면 `—`를 쓴다.
- Play 노트는 `notes.json`으로 뽑는다: `{"ko-KR": "...", "en-US": "...", "ja-JP": "...", "zh-TW": "..."}`
  (임시 폴더에 둔다).
- 숫자를 고치려면 `replace.json`을 만든다: `[["270세트","300세트"],["270 sets","300 sets"], ...]`.
  **네 언어의 표기를 모두 넣는다.** 숫자 앞뒤 단위가 언어마다 다르다.
- 앱 안의 what's-new 카드(`lib/whats_new.dart`, ARB)도 이번 판 내용과 맞는지 본다.

## 2. 빌드

먼저 시험을 돌린다.

```bash
flutter analyze && flutter test
```

그다음 두 스토어용으로 빌드한다.

```bash
flutter build appbundle --release --dart-define=REAL_ADS=true   # Play 프로덕션용. 테스트 트랙용은 REAL_ADS 를 빼고 따로 굽는다
flutter build ipa --release --dart-define=REAL_ADS=true --export-options-plist=ios/ExportOptions.plist   # ExportOptions 가 없으면 옵션 빼고
# 앱에 빌드 스크립트가 있으면 그것을 쓴다(실제 광고 유닛 ID 도 --dart-define 으로 넘기는 경우)
```

결과물이 맞는 판인지 확인한다.

```bash
plutil -p build/ios/archive/Runner.xcarchive/Products/Applications/Runner.app/Info.plist | grep -E "CFBundle(Short)?Version"
ls -la build/app/outputs/bundle/release/app-release.aab
```

빌드에는 10분 정도 걸린다. 두 빌드는 **백그라운드로** 돌리고, 끝나면 알림을 받는다.

**실제 광고는 `--dart-define=REAL_ADS=true` 로 구운 빌드에서만 나간다**(2026-10-28 AdMob 무효 트래픽 29일 정지 뒤 규칙).
- 넣는다: **스토어로 가는 iOS IPA**(TestFlight 와 App Store 가 같은 IPA)와 **Play 프로덕션 AAB**.
- 넣지 않는다: Play 내부·비공개 테스트 AAB, `flutter run --release`, 사이드로드 APK, 성능 측정·스크린샷 빌드. 깃발이 없으면 시험 광고라 빠뜨려도 안전한 쪽이다.
- 안드로이드가 아직 비공개 테스트뿐인 앱은 지금 올리는 안드로이드 빌드에 **넣지 않는다**.
- 앱이 스스로도 막는다: iOS TestFlight·Xcode 설치(`AppTransaction.environment != .production`), 안드로이드 Firebase Test Lab·Play 사전 출시 로봇(`firebase.test.lab`)은 깃발이 있어도 시험 광고.
- 주인 폰은 각 앱의 시험 기기 목록(`ownerTestDeviceIds` 등)에 들어 있어야 스토어 판에서도 시험 광고다.

## 3. App Store

1. 업로드한다. 3분 정도 걸리고, `UPLOAD SUCCEEDED`가 나오면 된 것이다.

   ```bash
   xcrun altool --upload-app --type ios -f "build/ios/ipa/<앱 이름>.ipa" --apiKey $ASC_KEY_ID --apiIssuer $ASC_ISSUER_ID
   ```

2. 처리가 끝나기를 기다린다. 처음 1~2분은 `[]`(빈 목록)이다. 그 뒤 `VALID`가 나와야 연결된다.
   아래를 백그라운드로 돌린다.

   ```bash
   until ASC_APP=<id> node $S/asc.mjs build <빌드번호> | grep -q VALID; do sleep 60; done
   ```

3. **새 버전과 문구도 API로 한다**(1.18.0부터, 웹 없이). 빌드 처리를 기다리는 동안 해도 된다.

   ```bash
   ASC_APP=<id> node $S/asc.mjs create <버전>                         # 이전 판의 설명·키워드를 이어받는다
   ASC_APP=<id> node $S/asc.mjs texts <버전> notes.json replace.json  # Play 와 같은 두 파일
   ASC_APP=<id> node $S/asc.mjs show <버전>                           # 넣은 글을 다시 읽어 확인
   ```

   - `texts`는 언어별 「새로운 기능」을 넣고, 설명·키워드·프로모션 텍스트에 같은 치환을 한다.
   - **새 버전의 프로모션 텍스트는 비어서 나온다**(1.17.0 ja/zh, 1.18.0 네 언어 모두). `texts`가 판매 중인
     버전의 것을 가져와 같은 치환을 해서 넣는다.
   - 상자 문자(U+2500 대)가 있으면 보내기 전에 멈춘다. 다시 돌려도 안전하다(이미 고친 쌍은 WARNING만 난다).
   - `show`의 출력에서 옛 숫자를 grep 해 0이 나와야 끝이다.
   - 스크린샷: `asc.mjs shots <버전>`(읽기), `asc.mjs upshots <버전> <locale> <dir>`(그 언어 6.9" 통째 교체).
     **심사 대기 중이면 잠겨 있다** — `cancel` → `upshots` → `submit`. Play 는 `play.mjs shots` / `upshots <lang> <dir> ...`.
     덤보 드랍 스크린샷 만들기: `store/compose_screenshots.py <ko|en|ja|zh>`(원본 `store/raw/<lang>_v2/`), Play 폭은
     `store/make_play_screenshots.py`. 원본은 시뮬레이터 언어를 바꿔 `--dart-define=DUMBO_SCREENSHOT=true` 로 찍는다.
     스테이지를 바꾸려면 시뮬레이터를 끈 채 앱 컨테이너의 `Library/Preferences/<bundle>.plist` 에서 `flutter.current_stage` 를 고친다
     (켜진 채 고치면 캐시가 덮는다).
   - **마케팅 URL**: `asc.mjs marketing <버전> [url]` (모든 언어). 광고 앱은 꼭 채운다 — AdMob 은 이 도메인에서 app-ads.txt 를 찾는다(덤보 월드 2026-12-08: 비어서 앱 인증 실패). 새 버전은 이전 판 값을 이어받는다.
   - 「헤더 및 검색 결과」(2026-10 신설) 그림만 웹이다. 스킬 `앱이미지생성` §5를 따른다.
   - **앱 미리보기 영상**도 API로 바꾼다(2.2.0부터): `asc.mjs uppreviews <버전> <locale> <mp4 …>`(최대 3개, 886×1920·30초),
     `asc.mjs previews <버전>` 으로 처리(COMPLETE) 확인. 새 버전은 이전 판의 영상을 이어받으니 바꿀 때만.
4. `ASC_APP=<id> node $S/asc.mjs attach <버전> <빌드번호>`로 빌드를 연결한다.
   웹에서 「빌드 추가」를 골라도 같다.
5. `ASC_APP=<id> node $S/asc.mjs submit <버전> [iapId ...]`로 **실제 심사 제출**을 한다.
   웹에서라면 「심사에 추가」 → 「심사를 위해 제출」이다.
   **`submit` 이 409 로 막히면** `asc.mjs` 는 오류를 600자에서 자른다 — 원문 `meta.associatedErrors` 를 봐야
   무엇이 비었는지 나온다. 지금까지 막힌 것(지금, 사업소식 1.1.0·1.1.1, 2026-10):
   - **빌드의 `usesNonExemptEncryption` 이 비어 있다.** 새 빌드마다 비어서 올라온다.
     `PATCH /v1/builds/<빌드id>` `{"usesNonExemptEncryption": false}`.
   - **버전의 `usesIdfa` 가 비어 있다.** 새 버전마다 비어 있다. 광고(AdMob)가 있으면
     `PATCH /v1/appStoreVersions/<버전id>` `{"usesIdfa": true}`.
   - 첫 제출이면 `appStoreReviewDetail` 연락처(이름·이메일·전화). 다음 버전부터는 이어받는다.
   - **그 앱의 첫 소모품은 API 로 못 낸다**(덤보 점프 진주, 2026-10-28) — `inAppPurchaseSubmissions` 가
     `FIRST_CONSUMABLE_MUST_BE_SUBMITTED_ON_VERSION` 으로 거절하는데, 버전이 초안에 있어도 같다. 오류는 삼켜지고
     `submit` 은 버전만 내 버린다. 웹(Chrome)에서: 버전 페이지 「심사에 추가」 → 상품 페이지마다 「심사에 추가 ⌄」 →
     「iOS 제출 초안」 → 「심사를 위해 제출」. 두 번째 소모품부터, 그리고 비소모품은 API 로 된다.
6. `state <버전>`이 `WAITING_FOR_REVIEW`인지 확인한다.

**광고가 있는 앱은 연령 등급의 「광고」를 「예」로 둔다.** 아니면 사람 심사 전에 자동 검사로 거절된다
(지금, 사업소식 1.1.1, 2026-10-24 — 「the app may include advertising but you did not select "Yes" for the
"Advertising" content descriptor」). 1.1.0 은 같은 설정으로 통과했으니 검사가 새로 생긴 것이다.
`GET /v1/apps/<id>/appInfos?include=ageRatingDeclaration` 로 편집 중인 appInfo 의 `advertising` 을 보고,
`false` 면 `PATCH /v1/ageRatingDeclarations/<id>` `{"advertising": true}`. 덤보 세 앱은 이미 `true` 다.

## 4. Google Play

```bash
PLAY_PKG=<pkg> node $S/play.mjs check                       # 지금 production 이 뭔지 먼저
PLAY_PKG=<pkg> node $S/play.mjs listings                    # 설명 전문 — replace.json 의 글자를 여기서 고른다
PLAY_PKG=<pkg> node $S/play.mjs release build/app/outputs/bundle/release/app-release.aab notes.json replace.json
```

`release`는 한 편집 안에서 차례로 한다: 번들 업로드 → `production`에 completed로 → 네 언어 설명 숫자 치환 → commit.
**commit이 곧 검토 요청이다.**

- 덤보 드랍은 관리형 게시가 꺼져 있어서, 승인되면 바로 공개된다.
- 출력에 `WARNING: "…" found in no listing`이 나오면 그 쌍은 아무 데도 안 맞은 것이다. 실제 설명을
  `check`로 다시 보고 고쳐서 `listing`으로 다시 낸다.
- 비공개 테스트에 낼 때는 `PLAY_TRACK=alpha`를 준다.
- 등록정보 미리보기 영상(YouTube)을 같이 바꾸려면 `PLAY_VIDEOS='{"ko-KR":"https://www.youtube.com/watch?v=…",…}'` 를 준다 — 같은 편집이라 검토 한 번.
  YouTube 업로드는 Chrome(YouTube Studio)에서 일부 공개·아동용 아님. 확장 업로드는 파일당 10MB라 2.2Mbps 로 다시 인코딩한 사본을 올린다.
- 한 언어 설명을 통째로 덮거나 스크린샷을 바꿀 때는 4·5번째 인자를 쓴다: `release <aab> <notes> - listing.json shots-dir`.
- **Play Console 웹에서 「저장」만 한 초안은 API 편집에 안 보이고, 게시되지도 않는다.**
  1.16.6 때 270/450으로 고친 웹 초안이 그대로 묵어 있었다. 등록정보는 처음부터 API로 바꾼다.
- 웹으로 해야 할 때의 요령:
  - 출시 노트 칸은 JS로 값을 넣으면 안 먹는다. 클릭하고 실제로 타이핑해야 한다.
  - 등록정보 칸은 `document.execCommand('insertText')`를 쓰면 들어간다.

## 5. 거둬들이고 다시 내기

1.17.0이 심사 대기 중일 때 1.17.1로 바꾼 일이 있었다(2026-10-12).

- **App Store**: `ASC_APP=<id> node $S/asc.mjs cancel`(웹이면 「심사에서 이 버전을 삭제」). 버전은 `DEVELOPER_REJECTED`(「개발자가 거부함」)가 된다.
  같은 버전 번호를 그대로 쓰려면 빌드 번호만 올려(1.18.0+72 → +73, 2026-10-19) `texts`·`attach`·`submit`을 다시 한다.
  같은 버전 번호를 고쳐 1.17.1로 바꾸거나 새 버전을 만들고, §3 4~5를 다시 한다.
- **Play**: 새 AAB로 `release`를 다시 돌린다. 검토 중인 production 출시가 새 출시로 바뀐다.
- 두 스토어 모두 `pubspec.yaml` 판 번호와 ledger, what's-new, 노트 파일을 새 번호로 맞추고 커밋한다.

### Apple 이 거절했을 때 (`state` 가 `REJECTED`)

빌드를 고칠 일이 아니면 **같은 빌드·같은 제출로 다시 낸다.** 새 버전·새 빌드를 만들지 않는다.

1. **사유는 API 로 안 나온다.** 제출(`reviewSubmissions`)은 `UNRESOLVED_ISSUES` 까지만 알려 준다.
   App Store Connect → 앱 → 배포 → 앱 심사의 메시지를 사용자에게 받는다(스크린샷이면 된다).
2. 사유를 고친다(메타데이터·등급·신고 등).
3. **거절된 항목을 「해결됨」으로 표시한다.** 이걸 빼고 제출만 다시 보내면 「Version is not ready to be
   submitted yet」 이 끝없이 나온다 — 15분 기다려도 안 풀렸다(2026-10-24).
   ```
   GET   /v1/reviewSubmissions/<제출id>/items                 → state REJECTED 인 항목 id
   PATCH /v1/reviewSubmissionItems/<항목id>  {"resolved": true}  → READY_FOR_REVIEW
   PATCH /v1/reviewSubmissions/<제출id>      {"submitted": true} → WAITING_FOR_REVIEW
   ```
4. `state <버전>` 이 `WAITING_FOR_REVIEW` 인지 본다. 다시 줄 맨 뒤로 가므로 심사는 다시 하루쯤 걸린다.

## 6. 승인 뒤 — 업데이트 안내 JSON (사용자가 "심사 완료됐어"라고 할 때)

1. **(모든 앱 공통 규칙, 2026-10-14 사용자 지시) JSON 을 올리기 전에 항상 양 스토어의 공개 버전이 일치하는지 확인한다.**
   둘 다 같은 버전(예: 1.3.2)이 **실제로 받아지는 상태**일 때만 올린다. 한쪽만 나왔을 때 올리면, 다른 쪽 사용자는 받을 수 없는 판으로 안내받는다.
   일치하지 않으면 올리지 않고, 어느 쪽이 무엇인지 보고하고 기다린다. 사용자가 "올려"라고 해도 먼저 확인한다.
   - Play API 의 production `completed` 는 **검토 중에도 같다** — 이것만으로 출시됐다고 하지 않는다. Play Console
     「게시 개요」에 「검토 중인 변경사항」이 없고 최근 게시일이 바뀌었는지(Chrome, 읽기만) 함께 본다.
   - `latest_version` 의 빌드 번호는 두 스토어 중 **낮은 쪽**으로 적는다(높은 쪽 사용자에게 창이 안 뜨게).

   ```bash
   curl -s "https://itunes.apple.com/lookup?id=<ASC_APP>&country=kr" | python3 -c "import sys,json;print(json.load(sys.stdin)['results'][0]['version'])"
   PLAY_PKG=<pkg> node $S/play.mjs check    # production 이 {"name":"<버전>","status":"completed"}
   ```

   `asc.mjs state`가 `READY_FOR_SALE`인지도 본다.
2. JSON을 고친다(앱 표의 사이트 저장소). 임시 폴더에 clone 하고,
   노트 파일 맨 아래의 초안대로 `latest_version`, `update_message`(ko), `update_message_en`을 바꾼다.
   `min_supported_version`은 사용자가 말할 때만 올린다. 그다음 커밋하고 push 한다.
3. 반영됐는지 GitHub API로 확인한다(즉시 반영된다).

   ```bash
   gh api repos/<github 사용자>/<사이트 저장소>/contents/app_version_config.json --jq .content | base64 -d
   ```

   앱이 읽는 raw.githubusercontent 주소는 **캐시 때문에 5분쯤 늦게** 바뀐다. 사용자에게도 그렇게 말한다.
4. 출시 기록(메모나 README)에 「<버전>+<빌드> 양 스토어 공개 <날짜>, 안내 JSON 올림」을 적는다.

## 7. 보고

한국어로 짧게 보고한다. 넣을 것:

- 각 스토어의 상태(심사 대기, 출시됨)
- 확인한 근거(빌드 번호, 트랙 출력)
- 남은 것(실기기 확인, 캐시 대기)

제출이 끝나면 알려 달라고 했으면, 끝나는 즉시 알린다.
