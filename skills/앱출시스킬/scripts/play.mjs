// Google Play — 명령줄에서 출시. 의존성 없음. 앱은 PLAY_PKG(패키지 이름)로, 트랙은 PLAY_TRACK(기본 production)으로 고른다.
//
//   PLAY_PKG=<pkg> node play.mjs check                         읽기만: 등록정보·모든 트랙, 편집은 버린다
//   PLAY_PKG=<pkg> node play.mjs listings                      읽기만: 언어별 설명 전문
//   PLAY_PKG=<pkg> node play.mjs release <aab> <notes.json> [replace.json] [listing.json] [shots-dir]
//   PLAY_PKG=<pkg> node play.mjs listing <replace.json>        등록정보 글자만 바꾸고 commit
//   PLAY_PKG=<pkg> node play.mjs video '{"ko-KR":"https://youtu.be/…"}'  언어별 미리보기 영상 링크만 바꾸고 commit
//   PLAY_PKG=<pkg> node play.mjs upshots <lang> <dir> [<lang> <dir> ...]  휴대전화 스크린샷 교체 후 commit
//
// notes.json:   {"ko-KR": "...", "en-US": "...", ...}         트랙 출시 노트(언어당 500자)
// replace.json: [["270세트","300세트"], ...]                 모든 언어 fullDescription·shortDescription 에서 글자 치환.
//               한 쌍이 어디서도 안 맞으면 WARNING — 조용히 안 바뀌는 게 제일 위험했다(덤보 드랍 2026-10-12).
// listing.json: {"language": "ko-KR", "fullDescription": "...", ...}  한 언어 통째로 덮기(선택)
// shots-dir:    휴대전화 스크린샷 PNG(이름 순서) — listing.json 의 언어에서 있던 것을 지우고 바꾼다
// PLAY_VIDEOS='{"ko-KR":"https://youtu.be/…", …}' 를 주면 release 가 같은 편집에서 언어별 미리보기 영상 링크도 바꾼다.
// 인자를 건너뛰려면 '-' 를 준다. release 는 번들 업로드 → 트랙 completed → 등록정보 → COMMIT = 곧 검토 요청이다.
// 열쇠: PLAY_KEY=<서비스 계정 JSON 경로> (출력하지 않는다). 서비스 계정에 그 앱 권한이 있어야 한다.
import { readFileSync, readdirSync } from 'node:fs';
import { createSign } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';

const PKG = process.env.PLAY_PKG;
if (!PKG) throw new Error('PLAY_PKG=<패키지> 를 주세요');
const TRACK = process.env.PLAY_TRACK || 'production';
if (!process.env.PLAY_KEY) throw new Error('PLAY_KEY=<서비스 계정 JSON 경로> 를 주세요');
const KEY = JSON.parse(readFileSync(process.env.PLAY_KEY.replace(/^~/, homedir()), 'utf8'));
const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}`;
const UP = `https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${PKG}`;
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const arg = (x) => (x && x !== '-' ? x : undefined);

async function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'RS256', typ: 'JWT' });
  const body = b64({ iss: KEY.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const sig = createSign('RSA-SHA256').update(`${head}.${body}`).sign(KEY.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${head}.${body}.${sig}` });
  const j = await r.json(); if (!j.access_token) throw new Error(`token: ${JSON.stringify(j)}`);
  return j.access_token;
}

let T;
async function call(method, url, body, headers = {}) {
  const r = await fetch(url, { method, headers: { authorization: `Bearer ${T}`,
    ...(body && !(body instanceof Buffer) ? { 'content-type': 'application/json' } : {}), ...headers },
    body: body instanceof Buffer ? body : body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${url.replace(API, '').replace(UP, '')} → ${r.status} ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : {};
}

async function fixListings(E, listings, path) {
  const pairs = JSON.parse(readFileSync(path, 'utf8'));
  const hits = new Map(pairs.map(([a]) => [a, 0]));
  for (const l of listings) {
    const fix = (s) => pairs.reduce((acc, [a, b]) => {
      if (acc.includes(a)) hits.set(a, hits.get(a) + 1);
      return acc.split(a).join(b);
    }, s || '');
    const full = fix(l.fullDescription), short = fix(l.shortDescription);
    if (full === l.fullDescription && short === l.shortDescription) continue;
    await call('PATCH', `${E}/listings/${l.language}`, { fullDescription: full, shortDescription: short });
    console.log('listing updated', l.language);
  }
  for (const [a, n] of hits) if (!n) console.log(`WARNING: "${a}" found in no listing`);
}

const [cmd, p1, p2, p3, p4, p5] = process.argv.slice(2);
T = await token();
const edit = await call('POST', `${API}/edits`, {});
const E = `${API}/edits/${edit.id}`;
try {
  const listings = (await call('GET', `${E}/listings`)).listings ?? [];
  const tracks = (await call('GET', `${E}/tracks`)).tracks ?? [];
  console.log('listings:', listings.map((l) => `${l.language} (${(l.fullDescription || '').length}자)`).join(', '));
  for (const t of tracks) console.log('track', t.track, JSON.stringify(t.releases?.map((r) => ({ name: r.name, status: r.status, codes: r.versionCodes }))));
  if (cmd === 'check') { await call('DELETE', E); console.log('edit discarded'); process.exit(0); }
  // Read-only: full descriptions, to find the exact strings a replace.json must match.
  // Read-only: how many phone screenshots each language has, and their first URL.
  if (cmd === 'shots') {
    for (const l of listings) {
      const imgs = (await call('GET', `${E}/listings/${l.language}/phoneScreenshots`)).images ?? [];
      console.log(l.language, imgs.length, imgs.map((i) => i.sha1.slice(0, 8)).join(' '));
    }
    await call('DELETE', E); process.exit(0);
  }
  if (cmd === 'listings') {
    for (const l of listings) console.log(`== ${l.language}\n${l.shortDescription}\n--\n${l.fullDescription}\n`);
    await call('DELETE', E); process.exit(0);
  }
  if (cmd === 'upshots') {
    const pairs = process.argv.slice(3);
    for (let i = 0; i < pairs.length; i += 2) {
      const [lang, dir] = [pairs[i], pairs[i + 1]];
      await call('DELETE', `${E}/listings/${lang}/phoneScreenshots`);
      for (const f of readdirSync(dir).filter((f) => f.endsWith('.png')).sort()) {
        await call('POST', `${UP}/edits/${edit.id}/listings/${lang}/phoneScreenshots?uploadType=media`,
          readFileSync(join(dir, f)), { 'content-type': 'image/png' });
        console.log('screenshot', lang, f);
      }
    }
  } else if (cmd === 'video') {
    for (const [language, video] of Object.entries(JSON.parse(p1))) {
      await call('PATCH', `${E}/listings/${language}`, { video });
      console.log('video', language, video);
    }
  } else if (cmd === 'listing') {
    await fixListings(E, listings, p1);
  } else if (cmd === 'release') {
    const bundle = await call('POST', `${UP}/edits/${edit.id}/bundles?uploadType=media`,
      readFileSync(p1), { 'content-type': 'application/octet-stream' });
    console.log('uploaded versionCode', bundle.versionCode);
    const notes = JSON.parse(readFileSync(p2, 'utf8'));
    await call('PUT', `${E}/tracks/${TRACK}`, { track: TRACK, releases: [{
      versionCodes: [String(bundle.versionCode)], status: 'completed',
      releaseNotes: Object.entries(notes).map(([language, text]) => ({ language, text })) }] });
    console.log(`track ${TRACK} set`);
    if (arg(p3)) await fixListings(E, listings, p3);
    if (process.env.PLAY_VIDEOS) {
      for (const [language, video] of Object.entries(JSON.parse(process.env.PLAY_VIDEOS))) {
        await call('PATCH', `${E}/listings/${language}`, { video });
        console.log('video', language, video);
      }
    }
    if (arg(p4)) {
      const l = JSON.parse(readFileSync(p4, 'utf8'));
      const cur = listings.find((x) => x.language === l.language) ?? {};
      await call('PUT', `${E}/listings/${l.language}`, { ...cur, ...l });
      console.log('listing replaced', l.language);
      if (arg(p5)) {
        await call('DELETE', `${E}/listings/${l.language}/phoneScreenshots`);
        for (const f of readdirSync(p5).filter((f) => f.endsWith('.png')).sort()) {
          await call('POST', `${UP}/edits/${edit.id}/listings/${l.language}/phoneScreenshots?uploadType=media`,
            readFileSync(join(p5, f)), { 'content-type': 'image/png' });
          console.log('screenshot', f);
        }
      }
    }
  } else {
    throw new Error('usage: check | listing <replace.json> | release <aab> <notes.json> [replace.json|-] [listing.json|-] [shots-dir]');
  }
  const done = await call('POST', `${E}:commit`);
  console.log('committed edit', done.id, '— sent for review');
} catch (e) {
  await call('DELETE', E).catch(() => {});
  console.error(String(e)); process.exit(1);
}
