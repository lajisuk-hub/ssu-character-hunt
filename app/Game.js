'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PLACES, NEAR_METERS, TYPE_LABEL, PRACTICE, TALKS, passMinutes, talkById, MISSION_GROUPS, ALL_MISSIONS, youtubeId, HERO_CHARS, INTRO_TEXT, PLANES, requiredStatus, requiredOk, REQUIRED_TAG } from '../lib/content';
import { cleanName, cleanSid, loadPlayer, mergePlayer, savePlayer, uploadPhoto, uploadBlob, elapsedMin, loadVisits, visitMin, isOldRecord } from '../lib/store';
import { Recorder } from './Extras';
import MapView from './MapView';
import Certificate from './Certificate';
import Talk from './Talk';
import Plan from './Plan';
import Roadmap, { roadmapCampus, NextSteps, roadmapAllDone, FinishGuide } from './Roadmap';
import BackCheck from './BackCheck';

export const KEY = 'ssu-practice-player';
export const readLocal = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (!isOldRecord(s)) return s;
    // 본 실습 전 시험 때 남은 기록이면 지우고 첫 화면부터(12-12)
    Object.keys(localStorage).filter(k => k === KEY || k.startsWith('ssu-finish-') || k.startsWith('ssu-alarm-')).forEach(k => localStorage.removeItem(k));
    return null;
  } catch { return null; }
};
export const writeLocal = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* 저장 안 돼도 서버에 남는다 */ } };
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const hm = t => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

function meters(a, b) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export default function Game() {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState(null);           // { sid, name, startedAt, returnedAt, plan, done, logs }
  const [screen, setScreen] = useState('start');
  const [tab, setTab] = useState('map');
  const [pos, setPos] = useState(null);
  const [geoErr, setGeoErr] = useState('');
  const [place, setPlace] = useState(null);
  const [room, setRoom] = useState(null);
  const [task, setTask] = useState(null);
  const [manual, setManual] = useState(false);
  const [caught, setCaught] = useState(null);
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(Date.now());
  const [focusId, setFocusId] = useState(null); // 미션에서 「지도에서 찾기」로 고른 장소
  const watch = useRef(null);
  const retTab = useRef(null);                   // 미션·토론방을 마치거나 뒤로 가면 돌아갈 탭(로드맵에서 왔으면 로드맵)
  const backTo = d => { setScreen('main'); setTab(retTab.current || d); retTab.current = null; };

  useEffect(() => {
    // 주소에 ?reset=1 이 있으면 이 휴대폰에 기억된 학번·이름을 지우고 첫 화면부터(서버 기록은 그대로, 12-09)
    if (new URLSearchParams(location.search).has('reset')) {
      try { Object.keys(localStorage).filter(k => k === KEY || k.startsWith('ssu-finish-')).forEach(k => localStorage.removeItem(k)); } catch { /* 무시 */ }
      history.replaceState(null, '', location.pathname);
    }
    const s = readLocal();
    if (s?.sid && s?.name) {
      meRef.current = s; setMe(s);
      setScreen(s.startedAt ? 'main' : 'intro');
      loadPlayer(s.sid, s.name).then(sv => { if (sv) put(mergePlayer(sv, meRef.current)); }).catch(() => {});
    }
    setReady(true);
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => { clearInterval(t); if (watch.current != null) navigator.geolocation?.clearWatch(watch.current); };
  }, []);

  // 기록 바꾸기: 화면·기기에 바로 반영하고 서버에도 합쳐 올린다(상태 갱신 함수 안에서 저장하지 않는다 — 두 번 불릴 수 있음)
  const meRef = useRef(null);
  const put = useCallback(m => { meRef.current = m; setMe(m); writeLocal(m); }, []);
  const update = useCallback(fn => {
    const next = fn(meRef.current);
    put(next);
    savePlayer(next)
      .then(row => { setNotice(''); put(mergePlayer(row, meRef.current)); })
      .catch(() => setNotice('인터넷이 약해요. 기록은 이 휴대폰에 먼저 남겨 두고 나중에 올릴게요.'));
  }, [put]);
  const addLog = useCallback((kind, label, extra = {}) => {
    const id = newId(), at = Date.now();
    update(p => ({ ...p, logs: { ...(p.logs || {}), [id]: { at, kind, label, ...extra } } }));
  }, [update]);

  const startGps = useCallback(() => {
    if (!navigator.geolocation) { setGeoErr('이 휴대폰에서는 위치를 쓸 수 없어요.'); return; }
    if (watch.current != null) return;
    watch.current = navigator.geolocation.watchPosition(
      p => { setGeoErr(''); setPos({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }); },
      e => setGeoErr(e.code === 1 ? '위치 사용이 꺼져 있어요. 「위치가 안 잡혀요」로 직접 찾을 수 있어요.' : '위치를 찾고 있어요. 건물 밖으로 나오면 더 잘 잡혀요.'),
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 },
    );
  }, []);
  useEffect(() => { if (screen === 'main' && tab === 'map') startGps(); }, [screen, tab, startGps]);

  // 30분마다 알림(달리기 앱처럼). 화면을 다시 켰을 때도 지난 알림을 한 번 보여 준다.
  const [alarm, setAlarm] = useState(null);
  // 내가 정한 미션을 다 마치면 한 번 「끝났어요」 안내 창(캐릭터 찾은 화면은 그 화면에서 안내)
  const [finishPop, setFinishPop] = useState(false);
  useEffect(() => {
    if (!me || me.returnedAt || !roadmapAllDone(me)) return;
    const k = `ssu-finish-${me.sid}-${me.name}`;
    try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch { /* 무시 */ }
    if (screen !== 'caught') setFinishPop(true);
  }, [me, screen]);
  useEffect(() => {
    const wake = () => { if (document.visibilityState === 'visible') setNow(Date.now()); };
    document.addEventListener('visibilitychange', wake);
    return () => document.removeEventListener('visibilitychange', wake);
  }, []);
  useEffect(() => {
    if (!me?.startedAt || me.returnedAt) return;
    const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
    const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* 무시 */ } };
    let next = null;
    // ① 모두 같은 시각 알림: 16:30 「30분 남았어요」, 17:00 「끝났어요」 — 실습을 시작한 그날만
    const day = new Date(me.startedAt).toDateString();
    if (new Date(now).toDateString() === day) {
      for (const [kind, clock] of [['end', PRACTICE.endClock], ['warn', PRACTICE.warnClock]]) {
        const [h, m] = clock.split(':').map(Number);
        const at = new Date(now); at.setHours(h, m, 0, 0);
        const key = `ssu-clock-${me.sid}-${me.name}-${day}-${kind}`;
        if (now >= at.getTime() && me.startedAt < at.getTime() && !lsGet(key)) {
          lsSet(key, '1');
          if (kind === 'end') lsSet(`ssu-clock-${me.sid}-${me.name}-${day}-warn`, '1');
          next = { kind }; break;
        }
      }
    }
    // ② 시작한 때부터 30분마다
    if (!next) {
      const step = Math.min(Math.floor(elapsedMin(me, now) / 30) * 30, PRACTICE.minutes);
      const key = `ssu-alarm-${me.sid}-${me.name}`;
      if (step >= 30 && step > (+lsGet(key) || 0)) { lsSet(key, String(step)); next = { kind: 'step', step }; }
    }
    if (!next) return;
    setAlarm(next);
    try { navigator.vibrate?.(next.kind === 'step' ? [300, 150, 300] : [500, 200, 500, 200, 500]); } catch { /* 무시 */ }
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const beeps = next.kind === 'step' ? [0, 0.28] : [0, 0.28, 0.56, 0.84];
      beeps.forEach(t => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.18, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t + 0.24); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.25); });
    } catch { /* 소리 없이도 팝업은 뜬다 */ }
  }, [me, now]);

  // 휴대폰 「뒤로 가기」를 눌러도 사이트가 닫히지 않고 앱 안에서 한 화면 뒤로 간다(원장님 12-08)
  const screenRef = useRef(screen);
  screenRef.current = screen;
  useEffect(() => {
    if (screen === 'start' || screen === 'intro') return;
    if (!window.history.state?.ssu) window.history.pushState({ ssu: 1 }, '');
  }, [screen]);
  useEffect(() => {
    let tm = null;
    const onPop = () => {
      const s = screenRef.current;
      if (s === 'start' || s === 'intro') return;
      window.history.pushState({ ssu: 1 }, '');
      if (s === 'task') backTo('mission');
      else if (s === 'talk') backTo('talk');
      else if (s !== 'main') setScreen('main');
      else { setNotice('뒤로 가기를 눌러도 실습 앱은 그대로예요. 시간은 계속 재지고 있어요.'); clearTimeout(tm); tm = setTimeout(() => setNotice(''), 4000); }
    };
    window.addEventListener('popstate', onPop);
    return () => { window.removeEventListener('popstate', onPop); clearTimeout(tm); };
  }, []);

  async function enter(sid, name) {
    const base = { sid: cleanSid(sid), name: cleanName(name) };
    let merged = readLocal()?.sid === base.sid && readLocal()?.name === base.name ? readLocal() : base;
    try { const sv = await loadPlayer(base.sid, base.name); if (sv) merged = mergePlayer(sv, merged); }
    catch { setNotice('인터넷이 약해요. 기록은 이 휴대폰에 먼저 남겨 둘게요.'); }
    merged = { ...merged, ...base };
    put(merged);
    savePlayer(merged).catch(() => {});
    setScreen(merged.startedAt ? 'main' : 'intro');
  }

  function startPractice() {
    update(p => ({ ...p, startedAt: p.startedAt || Date.now() }));
    setTab('plan');
    setScreen('main');
  }

  async function finishMission(p, rec) {
    const entry = { ...rec, at: Date.now(), manual };
    const logId = newId();
    update(prev => ({
      ...prev,
      done: { ...(prev.done || {}), [p.id]: entry },
      logs: { ...(prev.logs || {}), [logId]: { at: entry.at, kind: 'mission', label: `${p.name} 미션`, url: rec.photo || null } },
    }));
    setCaught(p);
    setScreen('caught');
  }

  function finishTask(it, rec) {
    const at = Date.now(), logId = newId();
    update(prev => ({
      ...prev,
      done: { ...(prev.done || {}), [it.id]: { ...rec, at } },
      logs: { ...(prev.logs || {}), [logId]: { at, kind: 'mission', label: `${it.groupName.split(' ')[0]} ${it.title}`, url: rec.photo || null } },
    }));
    backTo('mission');
  }

  if (!ready) return null;
  if (screen === 'start' || !me) return <Start initial={me} onEnter={enter} />;
  if (screen === 'intro') return <Intro me={me} onStart={startPractice} onOut={() => setScreen('start')} />;

  const done = me.done || {};
  const count = PLACES.filter(p => done[p.id]).length;
  const mins = elapsedMin(me, now);
  const goal = passMinutes();
  const returned = !!me.returnedAt;
  const reqs = requiredStatus(done);
  const reqOk = requiredOk(done);
  const passed = returned && mins >= goal;   // 시간만 채우면 인정(미션은 다 못 해도 됨, 12-09)

  if (screen === 'camera') return <CameraHunt place={place} onCatch={() => setScreen('mission')} onBack={() => setScreen('main')} />;
  if (screen === 'mission') return <Mission place={place} me={me} manual={manual} onDone={rec => finishMission(place, rec)} onBack={() => setScreen('main')} />;
  if (screen === 'task') return <Task item={task} me={me} onDone={rec => finishTask(task, rec)} onBack={() => backTo('mission')} />;
  if (screen === 'talk') {
    return <Talk room={room} me={me} onBack={() => backTo('talk')}
      onPosted={(kind, url) => {
        addLog(kind === 'text' ? 'talk' : kind, `${room.name}${kind === 'voice' ? ' 녹음' : kind === 'photo' ? ' 사진' : ' 대화'}`, { url: url || null, room: room.id });
        if (!meRef.current?.done?.[room.id]) update(p => ({ ...p, done: { ...(p.done || {}), [room.id]: { type: 'room', at: Date.now() } } }));
      }} />;
  }
  if (screen === 'back') {
    return <BackCheck me={me} inApp onBack={() => setScreen('main')}
      onReturned={at => update(p => ({ ...p, returnedAt: p.returnedAt || at }))} onCert={() => setScreen('cert')} />;
  }
  if (screen === 'cert') return <Certificate me={me} onName={n => update(p => ({ ...p, certName: n }))} onBack={() => setScreen('main')} />;
  // 로드맵 항목으로 바로 가기(로드맵·「다음 일정」 공통)
  function goItem(it) {
    if (it.group === 'campus') { setFocusId(it.id); setScreen('main'); setTab('map'); return; }
    retTab.current = 'plan';
    if (it.type === 'room') { setRoom(it.talk); setScreen('talk'); }
    else { setTask(ALL_MISSIONS.find(m => m.id === it.id)); setScreen('task'); }
  }
  if (screen === 'caught') {
    return (
      <div className="page center">
        <div className="caught-burst"><img src={caught.char.img} alt={caught.char.name} /></div>
        <h1>{caught.char.name}를 찾았어요!</h1>
        <p className="muted">{caught.name} 미션 완료 · {count}/{PLACES.length}</p>
        {notice && <p className="warn">{notice}</p>}
        <NextSteps me={me} onGo={goItem} onRoadmap={() => { setScreen('main'); setTab('plan'); }} onBack={() => setScreen('back')} />
        <button className="link" onClick={() => setScreen('main')}>지도로 돌아가기</button>
      </div>
    );
  }

  // 위치 기반 캐릭터 찾기 계산
  const left = PLACES.filter(p => !done[p.id]);
  const withDist = pos ? left.map(p => ({ p, d: meters(pos, p) })).sort((a, b) => a.d - b.d) : left.map(p => ({ p, d: null }));
  const closest = withDist[0];
  const nearOf = e => !!pos && !!e && e.d <= (e.p.near || NEAR_METERS) + Math.min(pos.acc || 0, 25);
  // 가까운 캐릭터가 있으면 그것을, 아니면 미션에서 고른 장소를 먼저 보여 준다
  const picked = withDist.find(e => e.p.id === (focusId || roadmapCampus(me)));
  const next = nearOf(closest) ? closest : (picked || closest);
  const near = nearOf(next);

  const timer = (
    <div className={`timer ${passed ? 'ok' : ''}`}>
      <div className="timer-row">
        <b>⏱ {returned ? '실습 끝' : '실습 중'} {mins}분</b>
        <span>{mins >= goal ? '인정 시간 채움 ✓' : `인정까지 ${goal - mins}분`}</span>
      </div>
      <div className="meter"><i style={{ width: `${Math.min(100, (mins / PRACTICE.minutes) * 100)}%` }} /><em style={{ left: `${PRACTICE.passRate * 100}%` }} /></div>
    </div>
  );

  return (
    <div className="app">
      {tab === 'map' && (
        <div className="map-screen with-tabs">
          <MapView pos={pos} done={done} onTalk={id => { setRoom(talkById(id)); setScreen('talk'); }} />
          <div className="map-top">
            <b>{me.name} 님 · {mins}분</b>
            <button className="relog" onClick={() => { if (confirm('다른 학번·이름으로 처음부터 들어갈까요?\n(지금까지 한 기록은 서버에 그대로 남아, 같은 학번·이름으로 다시 들어오면 이어져요)')) location.href = '/?reset=1'; }}>↩ 다시 들어가기</button>
            <button onClick={() => setTab('dex')}>📖 {count}/{PLACES.length}</button>
          </div>
          <div className="map-card">
            {count === PLACES.length ? (
              <h2>캐릭터를 모두 찾았어요! 🎉</h2>
            ) : near ? (
              <>
                <p className="eyebrow">가까이에 뭔가 있어요!</p>
                <h2>{next.p.name}</h2>
                <button className="big pulse" onClick={() => { setPlace(next.p); setManual(false); setScreen('camera'); }}>📷 캐릭터 찾기</button>
              </>
            ) : (
              <>
                <button className="back-plan" onClick={() => setTab('plan')}>‹ 📋 내 오늘 일정표로 돌아가기</button>
                <p className="eyebrow">{next && next === picked ? (pos ? '고른 장소까지' : '고른 장소 · 내 위치를 찾고 있어요') : (pos ? '가장 가까운 캐릭터' : '내 위치를 찾고 있어요')}</p>
                <h2>{next?.p.name}{next?.d != null && <span className="dist"> {Math.round(next.d)}m</span>}</h2>
                <p className="muted">{next?.p.hint}</p>
              </>
            )}
            {count < PLACES.length && <p className="small">📍 건물 안까지 안 들어가도 <b>근처에만 가면</b> 캐릭터가 열려요. 「📷 캐릭터 찾기」 단추만 누르면 돼요.</p>}
            <p className="small">💬 표시는 토론 쉼터예요. 눌러서 들어가요.</p>
            {geoErr && <p className="warn">{geoErr}</p>}
            {notice && <p className="warn">{notice}</p>}
            {count < PLACES.length && <button className="link" onClick={() => setTab('list')}>위치가 안 잡혀요</button>}
          </div>
        </div>
      )}

      {tab !== 'map' && (
        <div className="page has-tabs">
          {timer}
          {notice && <p className="warn">{notice}</p>}

          {tab === 'mission' && (
            <>
              <h2>🎯 미션 고르기</h2>
              <p className="muted">여러 묶음 가운데 하고 싶은 미션을 골라서 해요. 꼭 할 것은 「📋 오늘 일정」에서 골라요. 나머지는 다 하지 않아도 돼요. 미션 답은 마무리 시간에 함께 나눠요.</p>
              <p className="small">완료 {ALL_MISSIONS.filter(m => done[m.id]).length}/{ALL_MISSIONS.length}</p>
              <ReqBox reqs={reqs} />
              <button className="big" onClick={() => setTab('plan')}>📋 나의 오늘 일정표 보기</button>
              <a className="guide-link" href="/guide">🎬 사용법 영상 다시 보기</a>
              {MISSION_GROUPS.map(g => (
                <section key={g.id} className="mgroup">
                  <h3>{g.name}{REQUIRED_TAG[g.id] && <span className="req-tag">{REQUIRED_TAG[g.id]}</span>}</h3>
                  <p className="small">{g.desc}</p>
                  {g.id === 'gallery' && <a className="link-btn" href="/gallery" target="_blank" rel="noreferrer">🖼 사진 전시회 보러 가기</a>}
                  {g.id === 'pledge' && <a className="link-btn" href="https://ssu-village.vercel.app/#pledge" target="_blank" rel="noreferrer">✈️ 숭실 하늘에 날아다니는 다짐 보기</a>}
                  <ul className="list">
                    {g.items.map(it => {
                      const full = ALL_MISSIONS.find(m => m.id === it.id);
                      return (
                        <li key={it.id} className={done[it.id] ? 'got' : ''}>
                          <div><b>{it.title}</b>{it.kw && <em className="kw">🔑 {it.kw}</em>}<small>{it.type === 'place' ? it.q : it.q.slice(0, 46) + (it.q.length > 46 ? '…' : '')}</small></div>
                          {done[it.id] ? (it.type === 'pledge'
                            ? <span className="pledge-done"><span className="tag">완료</span>
                                <button className="mini" onClick={() => update(p => ({ ...p, done: { ...(p.done || {}), d1: { ...(p.done?.d1 || {}), hideName: !p.done?.d1?.hideName } } }))}>
                                  {done.d1?.hideName ? '🙂 이름 보이기' : '🙈 이름 숨기기'}</button>
                                <button className="mini" onClick={() => update(p => { const cur = PLANES.findIndex(o => o.id === p.done?.d1?.plane); const nx = PLANES[(cur + 1) % PLANES.length].id; return { ...p, done: { ...(p.done || {}), d1: { ...(p.done?.d1 || {}), plane: nx } } }; })}>
                                  {done.d1?.plane && <img className="mini-plane" src={`/planes/${done.d1.plane}.png`} alt="" />} 비행기 바꾸기</button></span>
                            : <span className="tag">완료</span>)
                            : it.type === 'place'
                              ? <button onClick={() => { setFocusId(it.id); setTab('map'); }}>지도에서 찾기</button>
                              : it.type === 'room'
                                ? <button onClick={() => { setRoom(it.talk); setScreen('talk'); }}>들어가기</button>
                                : <button onClick={() => { setTask(full); setScreen('task'); }}>{it.kw ? '보기' : '하기'}</button>}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </>
          )}

          {tab === 'plan' && (
            <>
              <Roadmap me={me}
                onSave={rm => update(p => ({ ...p, roadmap: rm, roadmapAt: Date.now() }))}
                onGo={goItem}
                onBack={() => setScreen('back')} onMissions={() => setTab('mission')} />
              <details className="install">
                <summary>⏰ (선택) 시간표도 짜 보기</summary>
                <Plan me={me} onSave={plan => update(p => ({ ...p, plan, planAt: Date.now() }))} />
              </details>
            </>
          )}

          {tab === 'talk' && (
            <>
              <h2>💬 토론 쉼터</h2>
              <p className="room-note">💬 <b>가상의 토론방입니다.</b> 채팅으로 토론합니다. 아래 방 2개 중 하나를 눌러 <b>토론방에 입장해 주세요.</b></p>
              <p className="muted">마음에 드는 질문의 방에 들어가 여러 명이 함께 이야기해요. 직접 만나도 되고, 각자 있는 곳에서 같은 방에 들어와도 돼요. 방 안에서 「🏡 3D 쉼터로 들어가기」를 누르면 캐릭터로 걸어 다니며 이야기할 수 있어요. 글·녹음·사진과 머문 시간이 모두 기록으로 남아요.</p>
              <p className="notice-box">📌 {PRACTICE.wrapNotice}</p>
              <ul className="list">
                {TALKS.map(t => (
                  <li key={t.id} className="talk-item">
                    <div><b>{t.name}</b><small>{t.topic}</small>{t.place && <small>📍 만나는 곳: {t.place}</small>}</div>
                    <button onClick={() => { setRoom(t); setScreen('talk'); }}>들어가기</button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {tab === 'check' && (
            <Proof me={me} returned={returned} passed={passed} mins={mins} goal={goal} reqs={reqs}
              onPhoto={async (label, file) => { const url = await uploadPhoto(me.sid, me.name, 'check', file); addLog('photo', label, { url }); }}
              onBack={() => setScreen('back')} onCert={() => setScreen('cert')} />
          )}

          {tab === 'dex' && (
            <>
              <h2>📖 내 도감 {count}/{PLACES.length}</h2>
              <div className="dex">
                {PLACES.map(p => (
                  <div key={p.id} className={done[p.id] ? 'card got' : 'card'}>
                    <img src={p.char.img} alt={done[p.id] ? p.char.name : '아직 못 찾은 캐릭터'} />
                    <b>{done[p.id] ? p.char.name : '???'}</b>
                    <small>{p.name} · {TYPE_LABEL[p.mission.type]}</small>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'list' && (
            <>
              <h2>직접 찾기</h2>
              <p className="muted">위치가 잡히지 않을 때 쓰는 방법이에요. 실제로 그 장소에 도착했을 때 눌러 주세요. 그곳의 <b>상징물을 사진으로 찍어</b> 인증해요.</p>
              <ul className="list">
                {PLACES.map(p => (
                  <li key={p.id}>
                    <div><b>{p.name}</b><small>{p.hint}</small>{p.symbol && <small>📷 찍을 것: {p.symbol}</small>}</div>
                    {done[p.id]
                      ? <span className="tag">완료</span>
                      : <button onClick={() => { setPlace(p); setManual(true); setScreen('camera'); }}>도착했어요</button>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {finishPop && !alarm && (
        <div className="alarm" role="dialog" aria-label="미션 완료 안내" onClick={() => setFinishPop(false)}>
          <div className="alarm-card" onClick={e => e.stopPropagation()}>
            <FinishGuide me={me} onBack={() => { setFinishPop(false); setScreen('back'); }} />
            <button className="btn-line" onClick={() => setFinishPop(false)}>닫기 (시간이 남아 더 할래요)</button>
          </div>
        </div>
      )}

      {alarm && (
        <div className="alarm" role="alertdialog" aria-label="실습 시간 알림" onClick={() => setAlarm(null)}>
          <div className="alarm-card" onClick={e => e.stopPropagation()}>
            <div className="big-emoji">⏰</div>
            {alarm.kind === 'warn' ? (
              <><h2>30분 남았어요</h2>
                <p><b>{PRACTICE.endClock}까지 {PRACTICE.returnGuide}</b>로 돌아와 주세요.</p>
                <p>돌아오면 「인증·도착」에서 QR을 찍어요. 남은 시간에 「✈️ 1년 뒤 나의 다짐」도 남겨 주세요!</p></>
            ) : alarm.kind === 'end' ? (
              <><h2>실습 시간이 끝났어요</h2>
                <p><b>지금 {PRACTICE.returnGuide}</b>로 돌아와 주세요.</p>
                <p>도착하면 「인증·도착」에서 QR을 찍어 주세요.</p></>
            ) : (
              <><h2>{alarm.step >= 60 ? `${Math.floor(alarm.step / 60)}시간${alarm.step % 60 ? ` ${alarm.step % 60}분` : ''}` : `${alarm.step}분`} 지났어요</h2>
                <p>{alarm.step >= PRACTICE.minutes
                  ? `실습 시간 2시간이 다 됐어요. ${PRACTICE.returnGuide}로 돌아와 QR을 찍어 주세요.`
                  : alarm.step >= passMinutes() ? '인정 시간을 채웠어요! 끝나면 돌아와 QR을 찍어 주세요.'
                  : `실습 인정(${passMinutes()}분)까지 ${passMinutes() - alarm.step}분 남았어요. 잘하고 있어요!`}</p></>
            )}
            <button className="big" onClick={() => setAlarm(null)}>확인</button>
          </div>
        </div>
      )}

      <nav className="tabs">
        {[['map', '🗺️', '지도'], ['mission', '🎯', '미션'], ['plan', '📋', '오늘 일정'], ['talk', '💬', '토론'], ['check', '✅', '인증·도착']].map(([k, i, t]) => (
          <button key={k} className={tab === k || (k === 'map' && tab === 'list') ? 'on' : ''} onClick={() => setTab(k)}><span>{i}</span>{t}</button>
        ))}
      </nav>
    </div>
  );
}

function Start({ initial, onEnter }) {
  const [sid, setSid] = useState(initial?.sid || '');
  const [name, setName] = useState(initial?.name || '');
  const [busy, setBusy] = useState(false);
  const ok = cleanSid(sid).length >= 4 && cleanName(name);
  const go = async e => { e.preventDefault(); if (!ok || busy) return; setBusy(true); await onEnter(sid, name); setBusy(false); };
  return (
    <form className="page center start" onSubmit={go}>
      <div className="hero-row">{HERO_CHARS.map(src => <img key={src} src={src} alt="" />)}</div>
      <p className="eyebrow">숭실대학교 교육대학원 유아교육전공</p>
      <h1>숭실 캠퍼스 실습</h1>
      <p className="muted">캐릭터 찾기 · 장소 미션 · 토론 쉼터<br />12월 12일(토) 15:00~17:00 · 2시간 자유 실습</p>
      <label>학번<input value={sid} onChange={e => setSid(e.target.value)} inputMode="numeric" maxLength={15} placeholder="학번" /></label>
      <label>이름<input value={name} onChange={e => setName(e.target.value)} maxLength={20} placeholder="이름" autoComplete="name" /></label>
      <button className="big" disabled={!ok || busy}>{busy ? '준비하고 있어요…' : '입장하기'}</button>
      <p className="small">다른 휴대폰에서도 같은 학번·이름으로 들어오면 기록이 이어져요.</p>
      <a className="guide-link" href="/guide">🎬 처음이면 사용법 영상 먼저 보기 (3분 41초)</a>
    </form>
  );
}

function Intro({ me, onStart, onOut }) {
  const [ios, setIos] = useState(false);
  useEffect(() => { setIos(/iPhone|iPad|iPod/.test(navigator.userAgent)); }, []);
  return (
    <div className="page">
      <header className="bar"><button className="plain" onClick={onOut}>← 다시 입력</button><b>{me.sid} {me.name}</b></header>
      <h1>2시간 자유 실습 안내</h1>
      <div className="intro-box">{INTRO_TEXT.map(t => <p key={t}>{t}</p>)}</div>
      <a className="guide-link" href="/guide">🎬 사용법 영상 보기 (3분 41초)</a>
      <ol className="steps">
        <li><b>「실습 시작」을 누르면 시간이 재지기 시작해요.</b> 먼저 <b>「오늘 할 것」 3가지(생각 나누기·숭실대 찾기·1년 뒤 다짐)를 골라 「📋 오늘 일정표」</b>를 만들어요. 그 순서대로 하면 돼요.</li>
        <li><b>🎬 영상을 보고 소감을 남겨요.</b> (영상 3개)</li>
        <li><b>❓ 질문 목록에서 마음에 닿는 질문을 골라</b> 내 생각을 정리해 적어요.</li>
        <li><b>🎙 짝과 토론해요.</b> 질문 하나를 골라 동료와 이야기 나누며 녹음하고, 정리본을 올려요.</li>
        <li><b>👥 여럿이 토론방에 들어가요.</b> 질문마다 방이 있어요. 3D 쉼터에서 캐릭터로 만나도 돼요.</li>
        <li><b>🏫 캠퍼스 곳곳에 숨은 캐릭터를 찾고</b>, 📸 오늘을 기념할 사진을 찍어 제목을 붙이면 사진 전시회에 전시돼요.</li>
        <li><b>✈️ 1년 뒤 나의 다짐</b>을 남기면 마무리 시간에 숭실 하늘을 종이비행기로 날아요.</li>
        <li><b>{PRACTICE.warnClock}에 「30분 남았어요」 알림</b>이 와요. <b>{PRACTICE.endClock}까지 {PRACTICE.returnGuide}</b>로 돌아와 QR을 찍으면 <b>실습 인정 패스 증명서</b>가 나와요.</li>
      </ol>
      <div className="req-box">
        <h3>✅ 패스 증명서를 받으려면</h3>
        <ol>
          <li>실습 시간 <b>{passMinutes()}분 이상</b> (2시간의 80%)</li>
          <li>끝나면 교실에서 <b>QR 찍기</b></li>
        </ol>
        <p className="small">이 두 가지면 미션을 다 못 해도 인정돼요. 아래 4가지 미션은 꼭 해 보시길 권해요.</p>
        <ul className="small">
          <li>생각 나누기 1개 · 숭실대 찾기 「최고의 한 컷」 · 사진 전시회 1장 · 1년 뒤 나의 다짐</li>
        </ul>
      </div>
      <p className="notice-box">📌 {PRACTICE.wrapNotice}</p>
      <details className="install">
        <summary>📲 앱처럼 홈 화면에 설치하기</summary>
        {ios
          ? <p>사파리 아래쪽 <b>공유(□↑)</b> → <b>홈 화면에 추가</b> → <b>추가</b>를 누르세요.</p>
          : <p>크롬 오른쪽 위 <b>⋮</b> → <b>홈 화면에 추가</b>(또는 <b>앱 설치</b>) → <b>설치</b>를 누르세요.</p>}
        <p className="small">설치하지 않고 이 화면 그대로 써도 똑같이 돼요.</p>
      </details>
      <button className="big" onClick={onStart}>▶ 실습 시작</button>
      <p className="small">걸을 때는 휴대폰 대신 앞을 봐 주세요.</p>
    </div>
  );
}

// 필수 4가지 체크 상자
function ReqBox({ reqs }) {
  const left = reqs.filter(r => !r.ok).length;
  return (
    <div className={`req-box ${left ? '' : 'ok'}`}>
      <h3>{left ? `✅ 필수 미션 ${reqs.length - left}/${reqs.length}` : '🎉 필수 미션을 모두 했어요!'}</h3>
      <ul>{reqs.map(r => <li key={r.id} className={r.ok ? 'got' : ''}><b>{r.ok ? '✔' : '○'} {r.label}</b><small>{r.desc}</small></li>)}</ul>
      <p className="small">패스 증명서는 실습 시간({passMinutes()}분)을 채우고 교실 QR을 찍으면 나와요. 미션을 다 못 해도 괜찮아요.</p>
    </div>
  );
}

function Proof({ me, returned, passed, mins, goal, reqs, onPhoto, onBack, onCert }) {
  const [label, setLabel] = useState('식사');
  const [visits, setVisits] = useState([]);
  useEffect(() => { loadVisits(me.sid, me.name).then(setVisits).catch(() => {}); }, [me.sid, me.name]);
  const roomMin = {};
  visits.forEach(v => { roomMin[v.room] = (roomMin[v.room] || 0) + visitMin(v); });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const logs = Object.entries(me.logs || {}).map(([id, l]) => ({ id, ...l })).sort((a, b) => b.at - a.at);
  const icon = { mission: '🎯', talk: '💬', voice: '🎤', photo: '📷' };
  return (
    <>
      {passed ? (
        <div className="pass-box">
          <h2>🎉 실습 인정!</h2>
          <p>{mins}분 실습 · 인정 기준 {goal}분</p>
          <button className="big" onClick={onCert}>🎓 패스 증명서 보기</button>
        </div>
      ) : returned ? (
        <div className="pass-box no"><h2>교실 도착 완료</h2>
          {mins < goal && <p>실습 {mins}분 · 인정 기준 {goal}분에 {goal - mins}분 모자라요.</p>}
          <p className="small">인정 시간을 채우면 증명서가 나와요.</p></div>
      ) : (
        <button className="big" onClick={onBack}>🏫 {PRACTICE.room}에 돌아왔어요 (QR · 코드)</button>
      )}
      {!passed && <ReqBox reqs={reqs} />}

      <section className="proof">
        <h2>📷 (선택) 식사·산책 사진 남기기</h2>
        <p className="muted">꼭 안 해도 돼요. 미션이 아닌 시간(식사·카페·산책)도 사진 한 장으로 「내 실습 기록」에 남길 수 있어요.</p>
        <div className="chips">
          {['식사', '차 마시기', '산책', '토론', '기타'].map(l => <button key={l} className={label === l ? 'on' : ''} onClick={() => setLabel(l)}>{l}</button>)}
        </div>
        <label className="file">
          {busy ? '올리고 있어요…' : `📷 「${label}」 사진 찍어 인증`}
          <input type="file" accept="image/*" capture="environment" disabled={busy} onChange={async e => {
            const f = e.target.files?.[0]; e.target.value = '';
            if (!f) return;
            setBusy(true); setErr('');
            try { await onPhoto(label, f); } catch { setErr('올리지 못했어요. 인터넷을 확인하고 다시 해 주세요.'); }
            setBusy(false);
          }} />
        </label>
        {err && <p className="warn">{err}</p>}
      </section>

      <section className="proof">
        {Object.keys(roomMin).length > 0 && (
          <div className="stay-box">
            <b>💬 토론방에 머문 시간</b>
            {TALKS.filter(t => roomMin[t.id] != null).map(t => <span key={t.id}>{t.name} {roomMin[t.id]}분</span>)}
          </div>
        )}
        <h2>내 실습 기록 {logs.length}개</h2>
        <p className="muted">시작 {me.startedAt ? hm(me.startedAt) : '-'}{me.returnedAt ? ` · 도착 ${hm(me.returnedAt)}` : ''}</p>
        <ul className="logs">
          {logs.map(l => (
            <li key={l.id}>
              <span>{hm(l.at)}</span>
              <b>{icon[l.kind] || '•'} {l.label}</b>
              {l.url && l.kind !== 'voice' && <img src={l.url} alt="" />}
            </li>
          ))}
          {!logs.length && <li className="small">아직 기록이 없어요.</li>}
        </ul>
      </section>
    </>
  );
}

function CameraHunt({ place, onCatch, onBack }) {
  const video = useRef(null);
  const [mode, setMode] = useState('loading');
  const [show, setShow] = useState(false);
  const [spot] = useState(() => ({ left: 22 + Math.random() * 40, top: 24 + Math.random() * 30 }));

  useEffect(() => {
    let stream, stopped = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('none');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (stopped) { stream.getTracks().forEach(t => t.stop()); return; }
        video.current.srcObject = stream;
        await video.current.play().catch(() => {});
        setMode('camera');
      } catch { if (!stopped) setMode('nocam'); }
    })();
    const t = setTimeout(() => setShow(true), 1300);
    return () => { stopped = true; clearTimeout(t); stream?.getTracks().forEach(tr => tr.stop()); };
  }, []);

  return (
    <div className={`cam ${mode}`}>
      <video ref={video} playsInline muted autoPlay />
      <div className="cam-top">
        <button onClick={onBack}>← 지도</button>
        <span>{show ? `🎉 ${place.char.name}를 찾았어요!` : `${place.name} 주변을 살펴보는 중…`}</span>
      </div>
      {mode === 'nocam' && !show && <p className="cam-note">카메라를 쓸 수 없어서 그림으로 보여 드려요.</p>}
      {show && (
        <div className="cam-found">
          <p>캐릭터가 나타났어요! 아래 단추를 눌러 주세요 👇</p>
          <button className="big pulse" onClick={onCatch}>🎉 찾으셨어요! 여기를 클릭하세요</button>
        </div>
      )}
      {show && (
        <button className="cam-char" style={{ left: `${spot.left}%`, top: `${spot.top}%` }} onClick={onCatch} aria-label={`${place.char.name} 누르기`}>
          <span className="tap-me">저를 눌러요! 👆</span>
          <img src={place.char.img} alt={place.char.name} />
        </button>
      )}
    </div>
  );
}

function Mission({ place, me, manual, onDone, onBack }) {
  const m = place.mission;
  const [picked, setPicked] = useState(null);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const correct = m.type === 'quiz' && picked === m.answer;
  const needSymbol = manual && !!place.symbol;   // 위치가 안 잡혀 직접 찾았으면 상징물 사진으로 인증
  const [sym, setSym] = useState(null);
  const [symPrev, setSymPrev] = useState('');

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => () => { if (symPrev) URL.revokeObjectURL(symPrev); }, [symPrev]);

  async function submit() {
    if (busy) return;
    setBusy(true); setErr('');
    try {
      const symbolPhoto = needSymbol ? await uploadPhoto(me.sid, me.name, `${place.id}-symbol`, sym) : null;
      if (m.type === 'quiz') await onDone({ type: 'quiz', answer: m.options[m.answer], symbolPhoto });
      else if (m.type === 'photo') await onDone({ type: 'photo', photo: await uploadPhoto(me.sid, me.name, place.id, file), symbolPhoto });
      else await onDone({ type: m.type, answer: text.trim(), symbolPhoto });
    } catch { setErr('올리지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'); setBusy(false); }
  }

  return (
    <div className="page mission">
      <header className="bar"><button className="plain" onClick={onBack}>← 지도</button><b>{place.name}</b></header>
      <div className="mission-head">
        <img src={place.char.img} alt={place.char.name} />
        <div><span className="tag">{TYPE_LABEL[m.type]}</span><h2>{m.q}</h2></div>
      </div>

      {m.type === 'quiz' && (
        <div className="options">
          {m.options.map((o, i) => (
            <button key={o} disabled={correct} className={picked === i ? (i === m.answer ? 'right' : 'wrong') : ''} onClick={() => setPicked(i)}>{o}</button>
          ))}
          {picked != null && !correct && <p className="warn">다시 골라 보세요.</p>}
          {correct && <p className="good">정답이에요! {m.explain}</p>}
        </div>
      )}
      {m.type === 'photo' && (
        <div className="photo-box">
          {preview && <img src={preview} alt="찍은 사진" />}
          <label className="file">
            {preview ? '📷 다시 찍기' : '📷 사진 찍기'}
            <input type="file" accept="image/*" capture="environment" onChange={e => {
              const f = e.target.files?.[0];
              if (f) { setFile(f); setPreview(URL.createObjectURL(f)); }
            }} />
          </label>
        </div>
      )}
      {(m.type === 'text' || m.type === 'ai') && (
        <textarea rows={7} value={text} onChange={e => setText(e.target.value)} maxLength={3000}
          placeholder={m.type === 'ai' ? 'AI의 답을 여기에 붙여 넣어 주세요' : '여기에 적어 주세요'} />
      )}
      {needSymbol && (
        <div className="photo-box symbol-box">
          <p><b>📍 이곳에 왔다는 인증</b> — 위치가 잡히지 않아 직접 찾았어요. <b>{place.symbol}</b>을(를) 사진으로 찍어 주세요.</p>
          {symPrev && <img src={symPrev} alt="상징물 사진" />}
          <label className="file">
            {symPrev ? '📷 다시 찍기' : '📷 상징물 찍기'}
            <input type="file" accept="image/*" capture="environment" onChange={e => { const f = e.target.files?.[0]; if (f) { setSym(f); setSymPrev(URL.createObjectURL(f)); } }} />
          </label>
        </div>
      )}
      {(m.type === 'text' || m.type === 'ai') && <p className="small">✏️ <b>5자 이상</b> 적어야 「미션 완료」가 눌려요.{text.trim().length < 5 && text.trim().length > 0 ? ` (지금 ${text.trim().length}자)` : ''}</p>}
      <p className="small">📌 미션 답은 마무리 정리 시간에 함께 나눠요.</p>

      {err && <p className="warn">{err}</p>}
      <button className="big" disabled={busy || (needSymbol && !sym) || (m.type === 'quiz' ? !correct : m.type === 'photo' ? !file : text.trim().length < 5)} onClick={submit}>
        {busy ? '올리고 있어요…' : '미션 완료'}
      </button>
    </div>
  );
}

// 영상·질문·짝 토론·사진 전시·나만의 것·다짐 미션
const PAIR_QUESTIONS = [
  ...MISSION_GROUPS.find(g => g.id === 'question').items.map(it => it.q),
  ...TALKS.map(t => t.topic).filter(q => !MISSION_GROUPS.find(g => g.id === 'question').items.some(it => it.q === q)),
];
function Task({ item, me, onDone, onBack }) {
  const [text, setText] = useState('');
  const [hideName, setHideName] = useState(false);   // 다짐: 비행기에 이름 숨기기
  const [planeId, setPlaneId] = useState(PLANES[0].id); // 다짐: 종이비행기 그림
  const [title, setTitle] = useState('');
  const [partner, setPartner] = useState('');
  const [pq, setPq] = useState('');
  const [voice, setVoice] = useState(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const yt = youtubeId(item.youtube);
  const t = item.type;
  const needPhoto = t === 'find' || t === 'gallery';
  const minLen = item.group === 'question' ? 100 : 5;   // 혼자 의견은 100자 이상(원장님 12-09)
  const ready = t === 'gallery' ? !!file && title.trim().length >= 2
    : t === 'pair' ? !!pq && !!voice && text.trim().length >= 10
    : text.trim().length >= minLen && (!needPhoto || file);

  async function submit() {
    if (busy || !ready) return;
    setBusy(true); setErr('');
    try {
      const photo = needPhoto ? await uploadPhoto(me.sid, me.name, item.id, file) : null;
      if (t === 'pair') {
        const vt = voice.type || '', fromName = (voice.name || '').match(/\.(\w{2,4})$/)?.[1]?.toLowerCase();
        const ext = fromName || (vt.includes('mp4') || vt.includes('aac') ? 'm4a' : vt.includes('mpeg') ? 'mp3' : vt.includes('wav') ? 'wav' : vt.includes('ogg') ? 'ogg' : 'webm');
        const url = await uploadBlob(me.sid, me.name, `pair-${item.id}`, voice, ext);
        onDone({ type: 'pair', question: pq, partner: partner.trim(), voice: url, answer: text.trim() });
      } else if (t === 'pledge') {
        onDone({ type: 'pledge', answer: text.trim(), drawing: null, hideName, plane: planeId }); // 그림 없이 글만 — 비행기가 날아다님(원장님 12-08)
      } else if (t === 'gallery') {
        onDone({ type: 'gallery', title: title.trim(), answer: text.trim(), photo });
      } else onDone({ type: t, answer: text.trim(), photo });
    } catch { setErr('올리지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'); setBusy(false); }
  }

  return (
    <div className="page mission">
      <header className="bar"><button className="plain" onClick={onBack}>← 미션 목록으로</button><b>{item.groupName}</b></header>
      <span className="tag" style={{ alignSelf: 'flex-start' }}>{item.title}</span>
      {item.kw && <p className="kw-big">🔑 {item.kw}</p>}
      {t === 'video' && (!yt
        ? <div className="video empty">🎬 영상이 곧 들어가요</div>
        : item.noEmbed
          ? <a className="video thumb-link" href={`https://youtu.be/${yt}`} target="_blank" rel="noreferrer">
              <img src={`https://img.youtube.com/vi/${yt}/hqdefault.jpg`} alt={`${item.title} 미리보기`} />
              <span>▶ 유튜브에서 보기 · {item.kw || item.title}</span>
            </a>
          : <div className="video"><iframe src={`https://www.youtube.com/embed/${yt}?rel=0&playsinline=1`} title={item.title} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></div>)}
      {t === 'video' && yt && <p className="small">{item.noEmbed ? '유튜브에서 영상을 다 본 뒤 이 화면으로 돌아와 답을 적어 주세요.' : <a href={`https://youtu.be/${yt}`} target="_blank" rel="noreferrer">유튜브에서 크게 보기</a>}</p>}
      {t === 'gallery' && <p className="photo-emph">📸 오늘을 기념할 사진을 찍어 주세요!</p>}
      <h2>{item.q}</h2>

      {t === 'pair' && (
        <>
          <div className="rec-first">
            <p className="step-label">① 🎙 바로 녹음 시작 — 누르면 휴대폰 마이크가 켜져요</p>
            <p className="small">처음 한 번 「마이크 허용」을 눌러 주세요. 다 이야기하면 「녹음 끝내기」를 눌러요. (최대 20분)</p>
            <Recorder maxSec={1200} onBlob={setVoice} />
          </div>
          <p className="step-label">② 함께 이야기한 질문 고르기</p>
          <div className="qpick">
            {PAIR_QUESTIONS.map(q => <button key={q} className={pq === q ? 'on' : ''} onClick={() => setPq(q)}>{q}</button>)}
          </div>
          <p className="step-label">③ 함께한 동료 이름</p>
          <input className="input" value={partner} onChange={e => setPartner(e.target.value)} maxLength={30} placeholder="예: 김숭실 선생님" />
          <p className="step-label">④ 녹음 정리본 — 나눈 이야기를 정리해 주세요</p>
          <SpeakButton onText={add => setText(v => (v ? v.replace(/\s*$/, ' ') : '') + add)} />
        </>
      )}

      {needPhoto && (
        <div className="photo-box">
          {preview && <img src={preview} alt="찍은 사진" />}
          <label className="file">
            {preview ? '📷 다시 찍기' : '📷 사진 찍기'}
            <input type="file" accept="image/*" capture="environment" onChange={e => { const f = e.target.files?.[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } }} />
          </label>
        </div>
      )}
      {t === 'gallery' && (
        <>
          <p className="step-label">사진 제목</p>
          <input className="input" value={title} onChange={e => setTitle(e.target.value)} maxLength={30} placeholder="예: 동기들과 함께한 숭실의 오후" />
          <p className="step-label">한 줄 이야기 (안 써도 돼요)</p>
          <input className="input" value={text} onChange={e => setText(e.target.value)} maxLength={80} placeholder="이 사진으로 기념하고 싶은 오늘" />
          <p className="small">🖼 올린 사진은 <a href="/gallery" target="_blank" rel="noreferrer">사진 전시회</a>에 바로 걸리고, 마무리 시간에 다 함께 보며 전시됩니다.</p>
        </>
      )}

      {item.group === 'question' && (
        <div className="solo-guide">
          <b>🙋 혼자 의견 남기기 · {minLen}자 이상</b>
          <span>직접 적거나, 「🎤 말로 하기」를 누르고 말하면 글자로 적혀요. 적힌 글은 고칠 수 있어요.</span>
          <SpeakButton onText={add => setText(v => (v ? v.replace(/\s*$/, ' ') : '') + add)} />
          <span className={`count ${text.trim().length >= minLen ? 'ok' : ''}`}>지금 {text.trim().length}자 / {minLen}자{text.trim().length >= minLen ? ' ✓' : ''}</span>
        </div>
      )}
      {t !== 'gallery' && (
        <textarea rows={item.group === 'question' ? 8 : t === 'pair' ? 8 : 6} value={text} onChange={e => setText(e.target.value)} maxLength={t === 'pledge' ? 300 : 3000}
          placeholder={t === 'pair' ? '누가 어떤 생각을 나눴는지, 함께 얻은 결론이나 새로 알게 된 것을 적어 주세요' : t === 'pledge' ? '예: 1년 뒤의 나는 아이 한 명 한 명의 이야기를 더 오래 들어 주는 교사가 되어 있을 거예요' : '여기에 적어 주세요'} />
      )}
      {t === 'pledge' && (
        <>
          <div className="plane-pick">
            <b>✈️ 내 종이비행기 고르기</b>
            <div className="plane-grid">
              {PLANES.map(o => (
                <button key={o.id} type="button" className={`plane-opt ${planeId === o.id ? 'on' : ''}`} onClick={() => setPlaneId(o.id)} aria-label={o.n}>
                  <img src={`/planes/${o.id}.png`} alt="" />
                  <span>{planeId === o.id ? '✔ ' : ''}{o.n}</span>
                </button>
              ))}
            </div>
            <small>고른 비행기가 숭실 하늘을 날아다녀요</small>
          </div>
          <label className="hide-name">
            <input type="checkbox" checked={hideName} onChange={e => setHideName(e.target.checked)} />
            <span><b>🙈 이름 숨기기</b><small>체크하면 비행기에 이름 대신 「익명의 선생님」으로 보여요.</small></span>
          </label>
          <p className="pledge-name">{hideName
            ? <>✍️ 이름 없이 <b>「익명의 선생님」</b>으로 날아가요. (학번도 보이지 않아요)</>
            : <>✍️ 이름은 따로 적지 않아도 돼요. 비행기에는 <b>{me.name}</b> 님 이름이 함께 붙어요. (학번은 보이지 않아요)</>}</p>
          <p className="small">✈️ 「다짐 날리기」를 누르면 <a href="https://ssu-village.vercel.app/#pledge" target="_blank" rel="noreferrer">숭실 캠퍼스 하늘</a>을 종이비행기로 날아다녀요. 적으면 이루어집니다 ✨</p>
        </>
      )}
      {t !== 'pledge' && t !== 'gallery' && <p className="small">📌 미션 답은 마무리 정리 시간에 함께 나눠요.</p>}
      {t === 'pair' && !ready && <p className="small">질문 고르기 · 녹음 · 정리본(10자 이상)을 다 하면 「미션 완료」가 눌려요.</p>}
      {err && <p className="warn">{err}</p>}
      <button className="big" disabled={busy || !ready} onClick={submit}>{busy ? '올리고 있어요…' : t === 'pledge' ? '✈️ 다짐 날리기' : '미션 완료'}</button>
      <button className="back-big" onClick={onBack}>← 미션 목록으로 돌아가기</button>
    </div>
  );
}

// 말로 하면 글자로 적어 주는 단추(휴대폰 브라우저 음성 인식, 한국어). 못 쓰는 기기는 키보드 마이크를 안내한다.
function SpeakButton({ onText }) {
  const rec = useRef(null);
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState('');
  const keep = useRef(onText); keep.current = onText;
  useEffect(() => () => { try { rec.current?.stop(); } catch { /* 무시 */ } }, []);
  const start = () => {
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) { setMsg('이 휴대폰 브라우저에서는 바로 받아쓰기가 안 돼요. 키보드의 🎤 마이크 단추를 눌러 말해 주세요.'); return; }
    const r = new SR();
    r.lang = 'ko-KR'; r.continuous = true; r.interimResults = false;
    r.onresult = e => { let t = ''; for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript; if (t.trim()) keep.current(t.trim()); };
    r.onerror = e => { setMsg(e.error === 'not-allowed' ? '마이크 사용을 허용해 주세요(주소창 옆 자물쇠 → 마이크 허용).' : '잘 안 들렸어요. 다시 눌러 말해 주세요.'); setOn(false); };
    r.onend = () => setOn(false);
    try { r.start(); rec.current = r; setOn(true); setMsg('듣고 있어요… 다 말하면 「멈추기」를 눌러 주세요.'); } catch { setMsg('다시 눌러 주세요.'); }
  };
  const stop = () => { try { rec.current?.stop(); } catch { /* 무시 */ } setOn(false); setMsg(''); };
  return (
    <>
      <button type="button" className={`speak-btn ${on ? 'on' : ''}`} onClick={on ? stop : start}>{on ? '⏹ 멈추기' : '🎤 말로 하기'}</button>
      {msg && <span className="speak-msg">{msg}</span>}
    </>
  );
}
