import { createClient } from '@supabase/supabase-js';
import { ALL_MISSIONS, PRACTICE } from './content';

// 전시회 앱들과 같은 Supabase 프로젝트·표·버킷을 쓴다(공개용 키).
// 줄 이름: 참가자 sch-s-<학번_이름>, 토론방 글 sch-m-<방>-<시각>-<난수>
// 이 표는 지우기가 막혀 있어서, 관리 화면의 「숨기기」는 hidden 표시만 한다.
const SUPABASE_URL = 'https://pgywpdodatjfpivxmymn.supabase.co';
const SUPABASE_KEY = 'sb_publishable_FeO3LdfFBB6KEwblcZPa2w_sW9dVuUg';
const TABLE = 'suseong_hub_content';
const BUCKET = 'suseong-hub';
const P = 'sch-s-';
const M = 'sch-m-';
const PIN_HASH = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4'; // 1234
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const hex = s => [...new TextEncoder().encode(s)].map(b => b.toString(16).padStart(2, '0')).join('');
export const cleanName = s => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 20);
export const cleanSid = s => String(s || '').replace(/[^0-9A-Za-z]/g, '').slice(0, 15);
const rowId = (sid, name) => P + hex(`${cleanSid(sid)}_${cleanName(name)}`);
const folder = (sid, name) => `ssu-hunt/${hex(`${cleanSid(sid)}_${cleanName(name)}`)}`;

export async function checkPin(pin) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pin));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('') === PIN_HASH;
}

async function fetchAll(prefix) {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(TABLE).select('id,data').like('id', `${prefix}%`).order('id').range(from, from + 999);
    if (error) throw new Error(error.message);
    all.push(...data);
    if (data.length < 1000) break;
  }
  return all;
}

// 본 실습 날(freshFrom)보다 먼저 시작한 시험 기록인지 — 이런 기록은 이어받지 않고 새로 시작한다
export const isOldRecord = d => !!d && (d.startedAt || d.updatedAt || Infinity) < PRACTICE.freshFrom;

export async function loadPlayer(sid, name) {
  const { data, error } = await supabase.from(TABLE).select('data').eq('id', rowId(sid, name)).maybeSingle();
  if (error) throw new Error(error.message);
  return data?.data && !isOldRecord(data.data) ? data.data : null;
}

const minNum = (a, b) => (a && b ? Math.min(a, b) : a || b || null);

// 서버와 기기 기록을 칸별로 합친다 — 빈 기기가 서버 기록을 지우지 못한다.
// 미션(done)·활동 인증(logs)은 합집합, 시작·돌아온 시각은 먼저 것, 계획은 나중에 고친 것.
export function mergePlayer(a = {}, b = {}) {
  const planA = a.planAt || 0, planB = b.planAt || 0;
  return {
    ...a, ...b,
    done: { ...(a.done || {}), ...(b.done || {}) },
    logs: { ...(a.logs || {}), ...(b.logs || {}) },
    plan: planB >= planA ? b.plan || a.plan || [] : a.plan || [],
    planAt: Math.max(planA, planB) || null,
    roadmap: (b.roadmapAt || 0) >= (a.roadmapAt || 0) ? b.roadmap || a.roadmap || {} : a.roadmap || {},
    roadmapAt: Math.max(a.roadmapAt || 0, b.roadmapAt || 0) || null,
    startedAt: minNum(a.startedAt, b.startedAt),
    returnedAt: minNum(a.returnedAt, b.returnedAt),
    hidden: a.hidden || false,
  };
}

export async function savePlayer(local) {
  const sid = cleanSid(local.sid), name = cleanName(local.name);
  const server = await loadPlayer(sid, name);
  const row = { ...mergePlayer(server || {}, local), sid, name, updatedAt: Date.now() };
  row.hidden = server?.hidden || false;
  const { error } = await supabase.from(TABLE).upsert({ id: rowId(sid, name), data: row });
  if (error) throw new Error(error.message);
  return row;
}

export async function loadPlayers(includeHidden = false) {
  const list = (await fetchAll(P)).map(r => ({ id: r.id, ...r.data }));
  return includeHidden ? list : list.filter(p => !p.hidden);
}

export async function setHidden(player, hidden) {
  const { id, ...data } = player;
  const { error } = await supabase.from(TABLE).upsert({ id, data: { ...data, hidden } });
  if (error) throw new Error(error.message);
}

// ── 파일 올리기 ──
async function putFile(path, blob, contentType) {
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType });
  if (error) throw new Error(error.message);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

// 사진은 긴 변 1280px JPEG로 줄여 올린다
export async function uploadPhoto(sid, name, tag, file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = url; });
    const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
    return putFile(`${folder(sid, name)}/${tag}-${Date.now()}.jpg`, blob, 'image/jpeg');
  } finally { URL.revokeObjectURL(url); }
}

export async function uploadVoice(sid, name, room, blob) {
  const type = blob.type || 'audio/webm';
  const ext = type.includes('mp4') || type.includes('aac') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
  return putFile(`${folder(sid, name)}/voice-${room}-${Date.now()}.${ext}`, blob, type.split(';')[0]);
}

// 짝 토론처럼 긴 녹음·손그림 그림 등 그대로 올리기
export async function uploadBlob(sid, name, tag, blob, ext) {
  return putFile(`${folder(sid, name)}/${tag}-${Date.now()}.${ext}`, blob, (blob.type || 'application/octet-stream').split(';')[0]);
}

// ── 머문 시간(흔적) ── 줄 이름 sch-v-<학번_이름 hex>-<방>-<들어온 시각>
// 실습 앱 토론방과 3D 쉼터가 같은 방식으로 30초마다 lastAt 을 고쳐 쓴다.
const V = 'sch-v-';
export async function saveVisit(sid, name, room, enterAt, src = 'app') {
  const h = hex(`${cleanSid(sid)}_${cleanName(name)}`);
  const data = { sid: cleanSid(sid), name: cleanName(name), room, enterAt, lastAt: Date.now(), src };
  const { error } = await supabase.from(TABLE).upsert({ id: `${V}${h}-${room}-${enterAt.toString(36)}`, data });
  if (error) throw new Error(error.message);
}
export async function loadVisits(sid, name) {
  const prefix = sid ? `${V}${hex(`${cleanSid(sid)}_${cleanName(name)}`)}-` : V;
  return (await fetchAll(prefix)).map(r => ({ id: r.id, ...r.data })).filter(v => !v.hidden);
}
export const visitMin = v => Math.max(0, Math.round(((v.lastAt || v.enterAt) - v.enterAt) / 60000));

// ── 토론 흐름 AI 정리 저장 ── 줄 이름 sch-sum-<방>
export async function saveSummary(room, data) {
  const { error } = await supabase.from(TABLE).upsert({ id: `sch-sum-${room}`, data: { ...data, room, at: Date.now() } });
  if (error) throw new Error(error.message);
}
export async function loadSummaries() {
  return Object.fromEntries((await fetchAll('sch-sum-')).filter(r => !r.data.hidden).map(r => [r.data.room, r.data]));
}

// ── 토론방 ──
export async function postMessage(room, msg) {
  const at = Date.now();
  const id = `${M}${room}-${at.toString(36).padStart(9, '0')}-${Math.random().toString(36).slice(2, 7)}`;
  const data = { ...msg, room, at, sid: cleanSid(msg.sid), name: cleanName(msg.name) };
  const { error } = await supabase.from(TABLE).upsert({ id, data });
  if (error) throw new Error(error.message);
  return { id, ...data };
}

export async function loadMessages(room) {
  const rows = await fetchAll(`${M}${room}-`);
  return rows.map(r => ({ id: r.id, ...r.data })).filter(m => !m.hidden);
}

export async function loadAllMessages() {
  return (await fetchAll(M)).map(r => ({ id: r.id, ...r.data }));
}

export async function hideMessage(m) {
  const { id, ...data } = m;
  const { error } = await supabase.from(TABLE).upsert({ id, data: { ...data, hidden: true } });
  if (error) throw new Error(error.message);
}

// ── 시간 계산 ──
// 실습 시간 = 시작부터 교실 QR을 찍을 때까지(아직이면 지금까지)
export const elapsedMin = (p, now = Date.now()) =>
  p?.startedAt ? Math.max(0, Math.floor(((p.returnedAt || now) - p.startedAt) / 60000)) : 0;

// 미션을 많이 한 순, 같으면 먼저 끝낸 순
export function rank(players) {
  const score = p => ALL_MISSIONS.filter(x => p.done?.[x.id]).length;
  return [...players]
    .map(p => ({ ...p, score: score(p) }))
    .sort((a, b) => b.score - a.score || (a.updatedAt || 0) - (b.updatedAt || 0));
}
