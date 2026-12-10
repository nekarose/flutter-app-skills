// App Store Connect API — 명령줄에서. 의존성 없음. 앱은 ASC_APP(숫자 앱 ID)로 고른다.
//
//   ASC_APP=<id> node asc.mjs build <buildNumber>            그 빌드의 처리 상태
//   ASC_APP=<id> node asc.mjs state <version>                버전 상태(PREPARE_FOR_SUBMISSION, WAITING_FOR_REVIEW, READY_FOR_SALE …)
//   ASC_APP=<id> node asc.mjs attach <version> <buildNumber>  버전에 빌드 연결(처리 끝난 빌드만)
//   ASC_APP=<id> node asc.mjs submit <version> [iapId ...]    버전(+앱 내 구입)을 심사 제출 — 실제 제출이다
//   ASC_APP=<id> node asc.mjs create <version>               새 iOS 버전(이전 판의 설명·키워드를 이어받는다)
//   ASC_APP=<id> node asc.mjs texts <version> <notes.json> [replace.json]
//        언어별 「새로운 기능」을 넣고, 설명·프로모션 텍스트·키워드에 글자 치환을 한다.
//        notes.json 은 Play 와 같은 키(ko-KR, en-US, ja-JP, zh-TW)를 쓴다. 안 맞은 치환 쌍은 WARNING.
//   ASC_APP=<id> node asc.mjs show <version>                 언어별 문구 전문(읽기만)
//   ASC_APP=<id> node asc.mjs upshots <version> <locale> <dir> [displayType]
//        그 언어의 휴대전화 스크린샷을 dir 의 PNG(이름 순)로 통째로 바꾼다. 기본 APP_IPHONE_67(6.9").
//        심사 대기 중인 버전은 잠겨 있다 — cancel 뒤에 올리고 다시 submit.
//   ASC_APP=<id> node asc.mjs uppreviews <version> <locale> <mp4 ...>
//        그 언어의 6.9" 앱 미리보기(IPHONE_67)를 주어진 mp4 들(최대 3개, 순서대로)로 통째로 바꾼다.
//        886x1920·30초 이하·H.264/AAC. 처리(COMPLETE)까지 몇 분 걸린다 — previews 로 상태를 본다.
//   ASC_APP=<id> node asc.mjs previews <version>            언어별 미리보기 개수와 처리 상태(읽기만)
//   ASC_APP=<id> node asc.mjs marketing <version> [url]      마케팅 URL 을 모든 언어에 (url 없으면 읽기만) — AdMob app-ads.txt 인증에 필요
//   ASC_APP=<id> node asc.mjs cancel                         심사 대기 중인 제출을 거둬들인다(웹의 「심사에서 이 버전을 삭제」)
//
// 업로드는 altool: xcrun altool --upload-app --type ios -f <ipa> --apiKey $ASC_KEY_ID --apiIssuer $ASC_ISSUER_ID
// 열쇠: ~/.appstoreconnect/private_keys/AuthKey_<ASC_KEY_ID>.p8 (출력하지 않는다). 팀 열쇠라 팀의 모든 앱에 쓴다.
import { readFileSync } from 'node:fs';
import { createSign } from 'node:crypto';
import { homedir } from 'node:os';

const KEY_ID = process.env.ASC_KEY_ID;
const ISSUER = process.env.ASC_ISSUER_ID;
if (!KEY_ID || !ISSUER) throw new Error('ASC_KEY_ID 와 ASC_ISSUER_ID 를 주세요');
const APP = process.env.ASC_APP;
if (!APP) throw new Error('ASC_APP=<앱 ID> 를 주세요');
const pem = readFileSync(`${homedir()}/.appstoreconnect/private_keys/AuthKey_${KEY_ID}.p8`, 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const unsigned = `${b64({ alg: 'ES256', kid: KEY_ID, typ: 'JWT' })}.${b64({ iss: ISSUER, iat: now, exp: now + 1200, aud: 'appstoreconnect-v1' })}`;
const sig = createSign('SHA256').update(unsigned).sign({ key: pem, dsaEncoding: 'ieee-p1363' }, 'base64url');
const T = `${unsigned}.${sig}`;
async function asc(path, init = {}) {
  const r = await fetch(`https://api.appstoreconnect.apple.com${path}`, { ...init,
    body: init.body && JSON.stringify(init.body),
    headers: { authorization: `Bearer ${T}`, 'content-type': 'application/json', ...(init.headers || {}) } });
  const text = await r.text();
  if (!r.ok) throw new Error(`${init.method || 'GET'} ${path} → ${r.status} ${text.slice(0, 600)}`);
  return text ? JSON.parse(text) : {};
}
const build = async (n) => (await asc(`/v1/builds?filter[app]=${APP}&filter[version]=${n}&fields[builds]=version,processingState,uploadedDate`)).data;
const version = async (v) => {
  const d = (await asc(`/v1/apps/${APP}/appStoreVersions?filter[versionString]=${v}&filter[platform]=IOS`)).data;
  if (!d.length) throw new Error(`version ${v} not found`);
  return d[0];
};

const [cmd, a, b, ...rest] = process.argv.slice(2);
if (cmd === 'build') {
  console.log(JSON.stringify((await build(a)).map((x) => ({ id: x.id, ...x.attributes }))));
} else if (cmd === 'state') {
  const v = await version(a);
  console.log(a, v.attributes.appStoreState);
} else if (cmd === 'create') {
  const r = await asc('/v1/appStoreVersions', { method: 'POST', body: { data: { type: 'appStoreVersions',
    attributes: { platform: 'IOS', versionString: a }, relationships: { app: { data: { type: 'apps', id: APP } } } } } });
  console.log('created', a, r.data.attributes.appStoreState);
} else if (cmd === 'texts' || cmd === 'show') {
  const v = await version(a);
  const locs = (await asc(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=50`)).data;
  if (cmd === 'show') {
    for (const l of locs) console.log(`== ${l.attributes.locale}\n[whatsNew] ${l.attributes.whatsNew}\n[promo] ${l.attributes.promotionalText}\n[keywords] ${l.attributes.keywords}\n${l.attributes.description}\n`);
  } else {
    const { readFileSync } = await import('node:fs');
    // App Store locale -> the Play-style key the notes file uses.
    const key = { ko: 'ko-KR', 'en-US': 'en-US', ja: 'ja-JP', 'zh-Hant': 'zh-TW' };
    const notes = JSON.parse(readFileSync(b, 'utf8'));
    const pairs = rest[0] ? JSON.parse(readFileSync(rest[0], 'utf8')) : [];
    const hits = new Map(pairs.map(([x]) => [x, 0]));
    const fix = (t) => pairs.reduce((acc, [x, y]) => { if (acc.includes(x)) hits.set(x, hits.get(x) + 1); return acc.split(x).join(y); }, t || '');
    // A new version comes up with promotional text EMPTY (seen 1.17.0 ja/zh, 1.18.0 all four),
    // so it is carried over from the version on sale, with the same replacements.
    const live = (await asc(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&filter[appStoreState]=READY_FOR_SALE`)).data[0];
    const livePromo = {};
    if (live) {
      for (const l of (await asc(`/v1/appStoreVersions/${live.id}/appStoreVersionLocalizations?limit=50`)).data) {
        livePromo[l.attributes.locale] = l.attributes.promotionalText;
      }
    }
    for (const l of locs) {
      const loc = l.attributes.locale;
      const attributes = { description: fix(l.attributes.description), keywords: fix(l.attributes.keywords) };
      const promo = l.attributes.promotionalText || livePromo[loc];
      if (promo) attributes.promotionalText = fix(promo);
      const note = notes[key[loc] ?? loc];
      if (note) attributes.whatsNew = note;
      else console.log(`WARNING: no notes for ${loc}`);
      if (/[\u2500-\u257f]/.test(JSON.stringify(attributes))) throw new Error(`${loc}: box-drawing character — App Store rejects it`);
      await asc(`/v1/appStoreVersionLocalizations/${l.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: l.id, attributes } } });
      console.log('updated', loc);
    }
    for (const [x, n] of hits) if (!n) console.log(`WARNING: "${x}" found in no localization`);
  }
} else if (cmd === 'shots') {
  const v = await version(a);
  for (const l of (await asc(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=50`)).data) {
    const sets = (await asc(`/v1/appStoreVersionLocalizations/${l.id}/appScreenshotSets?include=appScreenshots`));
    const out = sets.data.map((s) => `${s.attributes.screenshotDisplayType}:${s.relationships.appScreenshots.data.length}`);
    const names = (sets.included ?? []).map((x) => x.attributes.fileName).slice(0, 2);
    console.log(l.attributes.locale, out.join(' '), names.join(', '));
  }
} else if (cmd === 'upshots') {
  const { readFileSync, readdirSync } = await import('node:fs');
  const { createHash } = await import('node:crypto');
  const [locale, dir, type = 'APP_IPHONE_67'] = [b, ...rest];
  const v = await version(a);
  const loc = (await asc(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=50`)).data
    .find((l) => l.attributes.locale === locale);
  if (!loc) throw new Error(`no ${locale} localization on ${a}`);
  let set = (await asc(`/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets?include=appScreenshots`)).data
    .find((x) => x.attributes.screenshotDisplayType === type);
  if (set) {
    for (const old of set.relationships.appScreenshots.data) {
      await asc(`/v1/appScreenshots/${old.id}`, { method: 'DELETE' });
    }
    console.log('removed', set.relationships.appScreenshots.data.length, 'old');
  } else {
    set = (await asc('/v1/appScreenshotSets', { method: 'POST', body: { data: { type: 'appScreenshotSets',
      attributes: { screenshotDisplayType: type },
      relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } } } } })).data;
  }
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.png')).sort()) {
    const bytes = readFileSync(`${dir}/${f}`);
    const shot = (await asc('/v1/appScreenshots', { method: 'POST', body: { data: { type: 'appScreenshots',
      attributes: { fileName: f, fileSize: bytes.length },
      relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: set.id } } } } } })).data;
    for (const op of shot.attributes.uploadOperations) {
      const r = await fetch(op.url, { method: op.method,
        headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])),
        body: bytes.subarray(op.offset, op.offset + op.length) });
      if (!r.ok) throw new Error(`upload ${f} → ${r.status}`);
    }
    await asc(`/v1/appScreenshots/${shot.id}`, { method: 'PATCH', body: { data: { type: 'appScreenshots', id: shot.id,
      attributes: { uploaded: true, sourceFileChecksum: createHash('md5').update(bytes).digest('hex') } } } });
    console.log('uploaded', locale, f);
  }
} else if (cmd === 'previews') {
  const v = await version(a);
  for (const l of (await asc(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=50`)).data) {
    const sets = await asc(`/v1/appStoreVersionLocalizations/${l.id}/appPreviewSets?include=appPreviews`);
    const states = (sets.included ?? []).map((x) => `${x.attributes.fileName}:${x.attributes.assetDeliveryState?.state}`);
    console.log(l.attributes.locale, sets.data.map((s) => `${s.attributes.previewType}:${s.relationships.appPreviews.data.length}`).join(' '), states.join(', '));
  }
} else if (cmd === 'uppreviews') {
  const { readFileSync } = await import('node:fs');
  const { createHash } = await import('node:crypto');
  const { basename } = await import('node:path');
  const [locale, ...files] = [b, ...rest];
  if (!files.length || files.length > 3) throw new Error('mp4 1~3개');
  const v = await version(a);
  const loc = (await asc(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=50`)).data
    .find((l) => l.attributes.locale === locale);
  if (!loc) throw new Error(`no ${locale} localization on ${a}`);
  let set = (await asc(`/v1/appStoreVersionLocalizations/${loc.id}/appPreviewSets?include=appPreviews`)).data
    .find((x) => x.attributes.previewType === 'IPHONE_67');
  if (set) {
    for (const old of set.relationships.appPreviews.data) {
      await asc(`/v1/appPreviews/${old.id}`, { method: 'DELETE' });
    }
    console.log('removed', set.relationships.appPreviews.data.length, 'old preview(s)');
  } else {
    set = (await asc('/v1/appPreviewSets', { method: 'POST', body: { data: { type: 'appPreviewSets',
      attributes: { previewType: 'IPHONE_67' },
      relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } } } } })).data;
  }
  for (const f of files) {
    const bytes = readFileSync(f);
    const name = basename(f);
    const pv = (await asc('/v1/appPreviews', { method: 'POST', body: { data: { type: 'appPreviews',
      attributes: { fileName: name, fileSize: bytes.length, mimeType: 'video/mp4', previewFrameTimeCode: '00:00:05:00' },
      relationships: { appPreviewSet: { data: { type: 'appPreviewSets', id: set.id } } } } } })).data;
    for (const op of pv.attributes.uploadOperations) {
      const r = await fetch(op.url, { method: op.method,
        headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])),
        body: bytes.subarray(op.offset, op.offset + op.length) });
      if (!r.ok) throw new Error(`upload ${name} → ${r.status}`);
    }
    await asc(`/v1/appPreviews/${pv.id}`, { method: 'PATCH', body: { data: { type: 'appPreviews', id: pv.id,
      attributes: { uploaded: true, sourceFileChecksum: createHash('md5').update(bytes).digest('hex') } } } });
    console.log('uploaded', locale, name);
  }
} else if (cmd === 'marketing') {
  // 마케팅 URL(스토어의 개발자 웹사이트 · AdMob 이 app-ads.txt 를 찾는 도메인)을 모든 언어에 넣는다. b 가 없으면 읽기만.
  const v = await version(a);
  for (const l of (await asc(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=50`)).data) {
    if (b) await asc(`/v1/appStoreVersionLocalizations/${l.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: l.id, attributes: { marketingUrl: b } } } });
    const r = (await asc(`/v1/appStoreVersionLocalizations/${l.id}`)).data.attributes;
    console.log(l.attributes.locale, 'marketing', r.marketingUrl, '| support', r.supportUrl);
  }
} else if (cmd === 'cancel') {
  const subs = (await asc(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=WAITING_FOR_REVIEW,IN_REVIEW`)).data;
  if (!subs.length) console.log('nothing waiting for review');
  for (const sub of subs) {
    await asc(`/v1/reviewSubmissions/${sub.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: sub.id, attributes: { canceled: true } } } });
    console.log('canceled', sub.id, `(was ${sub.attributes.state})`);
  }
} else if (cmd === 'attach') {
  const [bd] = await build(b);
  if (!bd || bd.attributes.processingState !== 'VALID') throw new Error(`build ${b} not ready: ${bd?.attributes.processingState}`);
  const v = await version(a);
  await asc(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: { data: { type: 'builds', id: bd.id } } });
  console.log(`attached build ${b} to ${a} (${v.attributes.appStoreState})`);
} else if (cmd === 'submit') {
  const v = await version(a);
  const iaps = [b, ...rest].filter(Boolean);
  // 이미 열린 제출 초안이 있으면 그걸 쓴다(웹에서 만든 초안 포함).
  const open = (await asc(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW`)).data;
  const sub = open[0] ?? (await asc('/v1/reviewSubmissions', { method: 'POST', body: { data: { type: 'reviewSubmissions',
    attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } } } } })).data;
  const items = (await asc(`/v1/reviewSubmissions/${sub.id}/items?include=appStoreVersion`)).data;
  if (!items.some((i) => i.relationships?.appStoreVersion?.data?.id === v.id)) {
    await asc('/v1/reviewSubmissionItems', { method: 'POST', body: { data: { type: 'reviewSubmissionItems',
      relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.id } },
        appStoreVersion: { data: { type: 'appStoreVersions', id: v.id } } } } } });
    console.log('version added to submission');
  }
  // 앱 내 구입은 다음 앱 버전과 함께 심사받는다 — inAppPurchaseSubmissions.
  for (const id of iaps) {
    try {
      await asc('/v1/inAppPurchaseSubmissions', { method: 'POST', body: { data: { type: 'inAppPurchaseSubmissions',
        relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } } });
      console.log('iap submitted', id);
    } catch (e) { console.log('iap', id, String(e).slice(0, 300)); }
  }
  await asc(`/v1/reviewSubmissions/${sub.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } } });
  console.log('submitted for review', sub.id);
} else {
  console.log('usage: build <n> | state <version> | create <version> | texts <version> <notes> [replace] | show <version> | cancel | attach <version> <n> | submit <version> [iapId ...]');
}
