'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PLACES, NEAR_METERS, TYPE_LABEL, PRACTICE, TALKS, passMinutes, talkById, MISSION_GROUPS, ALL_MISSIONS, youtubeId, HERO_CHARS } from '../lib/content';
import { cleanName, cleanSid, loadPlayer, mergePlayer, savePlayer, uploadPhoto, elapsedMin } from '../lib/store';
import MapView from './MapView';
import Certificate from './Certificate';
import Talk from './Talk';
import Plan from './Plan';
import BackCheck from './BackCheck';

export const KEY = 'ssu-practice-player';
export const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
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
  const watch = useRef(null);

  useEffect(() => {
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
  useEffect(() => {
    const wake = () => { if (document.visibilityState === 'visible') setNow(Date.now()); };
    document.addEventListener('visibilitychange', wake);
    return () => document.removeEventListener('visibilitychange', wake);
  }, []);
  useEffect(() => {
    if (!me?.startedAt || me.returnedAt) return;
    const mins = elapsedMin(me, now);
    const step = Math.min(Math.floor(mins / 30) * 30, PRACTICE.minutes);
    if (step < 30) return;
    const key = `ssu-alarm-${me.sid}-${me.name}`;
    let last = 0;
    try { last = +localStorage.getItem(key) || 0; } catch { /* 무시 */ }
    if (step <= last) return;
    try { localStorage.setItem(key, String(step)); } catch { /* 무시 */ }
    setAlarm(step);
    try { navigator.vibrate?.([300, 150, 300]); } catch { /* 무시 */ }
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.28].forEach(t => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.18, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t + 0.24); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.25); });
    } catch { /* 소리 없이도 팝업은 뜬다 */ }
  }, [me, now]);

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
    setScreen('main'); setTab('mission');
  }

  if (!ready) return null;
  if (screen === 'start' || !me) return <Start initial={me} onEnter={enter} />;
  if (screen === 'intro') return <Intro me={me} onStart={startPractice} onOut={() => setScreen('start')} />;

  const done = me.done || {};
  const count = PLACES.filter(p => done[p.id]).length;
  const mins = elapsedMin(me, now);
  const goal = passMinutes();
  const returned = !!me.returnedAt;
  const passed = returned && mins >= goal;

  if (screen === 'camera') return <CameraHunt place={place} onCatch={() => setScreen('mission')} onBack={() => setScreen('main')} />;
  if (screen === 'mission') return <Mission place={place} me={me} onDone={rec => finishMission(place, rec)} onBack={() => setScreen('main')} />;
  if (screen === 'task') return <Task item={task} me={me} onDone={rec => finishTask(task, rec)} onBack={() => { setScreen('main'); setTab('mission'); }} />;
  if (screen === 'talk') {
    return <Talk room={room} me={me} onBack={() => { setScreen('main'); setTab('talk'); }}
      onPosted={(kind, url) => addLog(kind === 'text' ? 'talk' : kind, `${room.name}${kind === 'voice' ? ' 녹음' : kind === 'photo' ? ' 사진' : ' 대화'}`, { url: url || null, room: room.id })} />;
  }
  if (screen === 'back') {
    return <BackCheck me={me} inApp onBack={() => setScreen('main')}
      onReturned={at => update(p => ({ ...p, returnedAt: p.returnedAt || at }))} onCert={() => setScreen('cert')} />;
  }
  if (screen === 'cert') return <Certificate me={me} onName={n => update(p => ({ ...p, certName: n }))} onBack={() => setScreen('main')} />;
  if (screen === 'caught') {
    return (
      <div className="page center">
        <div className="caught-burst"><img src={caught.char.img} alt={caught.char.name} /></div>
        <h1>{caught.char.name}를 찾았어요!</h1>
        <p className="muted">{caught.name} 미션 완료 · {count}/{PLACES.length}</p>
        {notice && <p className="warn">{notice}</p>}
        <button className="big" onClick={() => setScreen('main')}>계속하기</button>
      </div>
    );
  }

  // 위치 기반 캐릭터 찾기 계산
  const left = PLACES.filter(p => !done[p.id]);
  const withDist = pos ? left.map(p => ({ p, d: meters(pos, p) })).sort((a, b) => a.d - b.d) : left.map(p => ({ p, d: null }));
  const next = withDist[0];
  const near = !!pos && next && next.d <= (next.p.near || NEAR_METERS) + Math.min(pos.acc || 0, 25);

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
                <p className="eyebrow">{pos ? '가장 가까운 캐릭터' : '내 위치를 찾고 있어요'}</p>
                <h2>{next?.p.name}{next?.d != null && <span className="dist"> {Math.round(next.d)}m</span>}</h2>
                <p className="muted">{next?.p.hint}</p>
              </>
            )}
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
              <p className="muted">네 가지 묶음에서 하고 싶은 미션을 골라서 해요. 다 하지 않아도 돼요. 미션 답은 마무리 시간에 함께 나눠요.</p>
              <p className="small">완료 {ALL_MISSIONS.filter(m => done[m.id]).length}/{ALL_MISSIONS.length}</p>
              {MISSION_GROUPS.map(g => (
                <section key={g.id} className="mgroup">
                  <h3>{g.name}</h3>
                  <p className="small">{g.desc}</p>
                  <ul className="list">
                    {g.items.map(it => {
                      const full = ALL_MISSIONS.find(m => m.id === it.id);
                      return (
                        <li key={it.id} className={done[it.id] ? 'got' : ''}>
                          <div><b>{it.title}</b><small>{it.type === 'place' ? it.q : it.q.slice(0, 46) + (it.q.length > 46 ? '…' : '')}</small></div>
                          {done[it.id] ? <span className="tag">완료</span>
                            : it.type === 'place'
                              ? <button onClick={() => setTab('map')}>지도에서 찾기</button>
                              : <button onClick={() => { setTask(full); setScreen('task'); }}>하기</button>}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </>
          )}

          {tab === 'plan' && <Plan me={me} onSave={plan => update(p => ({ ...p, plan, planAt: Date.now() }))} />}

          {tab === 'talk' && (
            <>
              <h2>💬 토론 쉼터</h2>
              <p className="muted">쉼터에 가서 들어가도 되고, 카페·식당에서 함께 있는 분들과 같은 방에 들어가 이야기해도 돼요. 글·녹음·사진 모두 실습 인증으로 남아요.</p>
              <p className="notice-box">📌 {PRACTICE.wrapNotice}</p>
              <ul className="list">
                {TALKS.map(t => (
                  <li key={t.id} className="talk-item">
                    <div><b>{t.name}</b><small>{t.topic}</small></div>
                    <button onClick={() => { setRoom(t); setScreen('talk'); }}>들어가기</button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {tab === 'check' && (
            <Proof me={me} returned={returned} passed={passed} mins={mins} goal={goal}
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
              <p className="muted">위치가 잡히지 않을 때 쓰는 방법이에요. 실제로 그 장소에 도착했을 때 눌러 주세요.</p>
              <ul className="list">
                {PLACES.map(p => (
                  <li key={p.id}>
                    <div><b>{p.name}</b><small>{p.hint}</small></div>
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

      {alarm && (
        <div className="alarm" role="alertdialog" aria-label="실습 시간 알림" onClick={() => setAlarm(null)}>
          <div className="alarm-card" onClick={e => e.stopPropagation()}>
            <div className="big-emoji">⏰</div>
            <h2>{alarm >= 60 ? `${Math.floor(alarm / 60)}시간${alarm % 60 ? ` ${alarm % 60}분` : ''}` : `${alarm}분`} 지났어요</h2>
            <p>{alarm >= PRACTICE.minutes
              ? `실습 시간 2시간이 다 됐어요. ${PRACTICE.room}로 돌아와 QR을 찍어 주세요.`
              : alarm >= passMinutes() ? '인정 시간을 채웠어요! 끝나면 교실에서 QR을 찍어 주세요.'
              : `실습 인정(${passMinutes()}분)까지 ${passMinutes() - alarm}분 남았어요. 잘하고 있어요!`}</p>
            <button className="big" onClick={() => setAlarm(null)}>확인</button>
          </div>
        </div>
      )}

      <nav className="tabs">
        {[['map', '🗺️', '지도'], ['mission', '🎯', '미션'], ['plan', '📝', '계획'], ['talk', '💬', '토론'], ['check', '✅', '인증·도착']].map(([k, i, t]) => (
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
      <ol className="steps">
        <li><b>「실습 시작」을 누르면 시간이 재지기 시작해요.</b></li>
        <li><b>지도를 보고 2시간 계획을 직접 세워요.</b> 식사·차 마시기도 계획에 넣어도 돼요.</li>
        <li><b>캐릭터를 찾고 장소 미션의 질문에 답해요.</b></li>
        <li><b>토론 쉼터에서 발문을 놓고 서로 생각을 나눠요.</b> 글·녹음·사진 모두 돼요. 카페에서 함께 앱을 켜고 같은 방에 들어가도 돼요.</li>
        <li><b>사진 인증·대화·미션이 모두 실습 기록으로 남아요.</b></li>
        <li><b>17:00까지 {PRACTICE.room}로 돌아와 QR을 찍어요.</b> {passMinutes()}분(80%) 이상이면 <b>실습 인정 패스 증명서</b>가 나와요.</li>
      </ol>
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

function Proof({ me, returned, passed, mins, goal, onPhoto, onBack, onCert }) {
  const [label, setLabel] = useState('식사');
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
        <div className="pass-box no"><h2>교실 도착 완료</h2><p>실습 {mins}분 · 인정 기준 {goal}분에 {goal - mins}분 모자라요.</p></div>
      ) : (
        <button className="big" onClick={onBack}>🏫 {PRACTICE.room}에 돌아왔어요 (QR · 코드)</button>
      )}

      <section className="proof">
        <h2>📷 지금 하는 활동 인증하기</h2>
        <p className="muted">식사·카페·산책 중에도 사진 한 장으로 인증을 남길 수 있어요.</p>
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
        <span>{show ? `${place.char.name}를 눌러 주세요!` : `${place.name} 주변을 살펴보는 중…`}</span>
      </div>
      {mode === 'nocam' && <p className="cam-note">카메라를 쓸 수 없어서 그림으로 보여 드려요.</p>}
      {show && (
        <button className="cam-char" style={{ left: `${spot.left}%`, top: `${spot.top}%` }} onClick={onCatch} aria-label={`${place.char.name} 누르기`}>
          <img src={place.char.img} alt={place.char.name} />
        </button>
      )}
    </div>
  );
}

function Mission({ place, me, onDone, onBack }) {
  const m = place.mission;
  const [picked, setPicked] = useState(null);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const correct = m.type === 'quiz' && picked === m.answer;

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function submit() {
    if (busy) return;
    setBusy(true); setErr('');
    try {
      if (m.type === 'quiz') await onDone({ type: 'quiz', answer: m.options[m.answer] });
      else if (m.type === 'photo') await onDone({ type: 'photo', photo: await uploadPhoto(me.sid, me.name, place.id, file) });
      else await onDone({ type: m.type, answer: text.trim() });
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
      <p className="small">📌 미션 답은 마무리 정리 시간에 함께 나눠요.</p>

      {err && <p className="warn">{err}</p>}
      <button className="big" disabled={busy || (m.type === 'quiz' ? !correct : m.type === 'photo' ? !file : text.trim().length < 5)} onClick={submit}>
        {busy ? '올리고 있어요…' : '미션 완료'}
      </button>
    </div>
  );
}

// 영상·질문·나만의 것 찾기 미션
function Task({ item, me, onDone, onBack }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const yt = youtubeId(item.youtube);
  const needPhoto = item.type === 'find';
  const ready = text.trim().length >= 5 && (!needPhoto || file);

  async function submit() {
    if (busy || !ready) return;
    setBusy(true); setErr('');
    try {
      const photo = needPhoto ? await uploadPhoto(me.sid, me.name, item.id, file) : null;
      onDone({ type: item.type, answer: text.trim(), photo });
    } catch { setErr('올리지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'); setBusy(false); }
  }

  return (
    <div className="page mission">
      <header className="bar"><button className="plain" onClick={onBack}>← 미션</button><b>{item.groupName}</b></header>
      <span className="tag" style={{ alignSelf: 'flex-start' }}>{item.title}</span>
      {item.type === 'video' && (!yt
        ? <div className="video empty">🎬 영상이 곧 들어가요</div>
        : item.noEmbed
          ? <a className="video thumb-link" href={`https://youtu.be/${yt}`} target="_blank" rel="noreferrer">
              <img src={`https://img.youtube.com/vi/${yt}/hqdefault.jpg`} alt={`${item.title} 미리보기`} />
              <span>▶ 유튜브에서 보기</span>
            </a>
          : <div className="video"><iframe src={`https://www.youtube.com/embed/${yt}?rel=0&playsinline=1`} title={item.title} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></div>)}
      {item.type === 'video' && yt && <p className="small">{item.noEmbed ? '유튜브에서 영상을 다 본 뒤 이 화면으로 돌아와 답을 적어 주세요.' : <a href={`https://youtu.be/${yt}`} target="_blank" rel="noreferrer">유튜브에서 크게 보기</a>}</p>}
      <h2>{item.q}</h2>
      {needPhoto && (
        <div className="photo-box">
          {preview && <img src={preview} alt="찍은 사진" />}
          <label className="file">
            {preview ? '📷 다시 찍기' : '📷 사진 찍기'}
            <input type="file" accept="image/*" capture="environment" onChange={e => { const f = e.target.files?.[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } }} />
          </label>
        </div>
      )}
      <textarea rows={6} value={text} onChange={e => setText(e.target.value)} maxLength={3000} placeholder="여기에 적어 주세요" />
      <p className="small">📌 미션 답은 마무리 정리 시간에 함께 나눠요.</p>
      {err && <p className="warn">{err}</p>}
      <button className="big" disabled={busy || !ready} onClick={submit}>{busy ? '올리고 있어요…' : '미션 완료'}</button>
    </div>
  );
}
