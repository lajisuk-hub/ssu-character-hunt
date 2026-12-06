'use client';
import { useEffect, useState } from 'react';
import { PLACES, TYPE_LABEL, TALKS, passMinutes, ALL_MISSIONS } from '../../lib/content';
import { checkPin, loadPlayers, loadAllMessages, setHidden, hideMessage, elapsedMin, rank } from '../../lib/store';
import { actName } from '../Plan';

const hm = t => { if (!t) return '-'; const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const icon = { mission: '🎯', talk: '💬', voice: '🎤', photo: '📷' };

// 원장님 모아 보기: 사람별 시간·계획 / 미션 답 / 토론방. 화면만 잠그는 간단한 비밀번호다.
export default function Admin() {
  const [ok, setOk] = useState(false);
  const [pin, setPin] = useState('');
  const [bad, setBad] = useState(false);
  const [list, setList] = useState([]);
  const [msgs, setMsgs] = useState([]);
  const [view, setView] = useState('people');
  const [open, setOpen] = useState(null);
  const [auto, setAuto] = useState(true);
  const [big, setBig] = useState(false);
  const [err, setErr] = useState('');
  const [now, setNow] = useState(Date.now());

  const read = () => Promise.all([loadPlayers(true), loadAllMessages()])
    .then(([l, m]) => { setList(rank(l)); setMsgs(m); setErr(''); setNow(Date.now()); })
    .catch(() => setErr('기록을 읽지 못했어요.'));
  useEffect(() => {
    if (!ok) return;
    read();
    if (!auto) return;
    const t = setInterval(read, 10000);
    return () => clearInterval(t);
  }, [ok, auto]);

  if (!ok) {
    return (
      <form className="page center" onSubmit={async e => { e.preventDefault(); (await checkPin(pin)) ? setOk(true) : setBad(true); }}>
        <h1>모아 보기</h1>
        <label>비밀번호<input type="password" inputMode="numeric" value={pin} onChange={e => setPin(e.target.value)} /></label>
        {bad && <p className="warn">비밀번호가 달라요.</p>}
        <button className="big">들어가기</button>
      </form>
    );
  }

  const shown = list.filter(p => !p.hidden);
  const hidden = list.filter(p => p.hidden);
  const goal = passMinutes();
  const hiddenPeople = new Set(hidden.map(p => `${p.sid}_${p.name}`));
  const liveMsgs = msgs.filter(m => !m.hidden && !hiddenPeople.has(`${m.sid}_${m.name}`));
  const Answer = ({ r }) => r.photo
    ? <a href={r.photo} target="_blank" rel="noreferrer"><img className="thumb" src={r.photo} alt="올린 사진" /></a>
    : <p className="answer">{r.answer}</p>;
  const passedN = shown.filter(p => p.returnedAt && elapsedMin(p) >= goal).length;

  return (
    <main className={`admin ${big ? 'big-text' : ''}`}>
      <header className="bar admin-bar">
        <b>모아 보기 · {shown.length}명 · 인정 {passedN}명</b>
        <span>
          {[['people', '사람별'], ['mission', '미션 답'], ['talk', '토론']].map(([k, t]) => (
            <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{t}</button>
          ))}
          <button onClick={read}>새로고침</button>
          <label className="mini-check"><input type="checkbox" checked={auto} onChange={e => setAuto(e.target.checked)} /> 10초마다</label>
          <label className="mini-check"><input type="checkbox" checked={big} onChange={e => setBig(e.target.checked)} /> 크게(발표용)</label>
          <a href="/qr" target="_blank" rel="noreferrer">QR 인쇄</a>
          <a href="/board" target="_blank" rel="noreferrer">순위표</a>
        </span>
      </header>
      {err && <p className="warn">{err}</p>}

      {view === 'people' && (
        <>
          <div className="table-wrap">
            <table className="people">
              <thead><tr><th>학번</th><th>이름</th><th>시작</th><th>도착</th><th>실습</th><th>인정</th><th>미션</th><th>토론</th><th>인증</th><th>계획</th><th /></tr></thead>
              <tbody>
                {shown.map(s => {
                  const mins = elapsedMin(s, now);
                  const logs = Object.values(s.logs || {});
                  const pass = s.returnedAt && mins >= goal;
                  return (
                    <tr key={s.id} className={open === s.id ? 'open' : ''} onClick={() => setOpen(open === s.id ? null : s.id)}>
                      <td>{s.sid}</td><td><b>{s.name}</b></td><td>{hm(s.startedAt)}</td><td>{hm(s.returnedAt)}</td>
                      <td>{s.startedAt ? `${mins}분` : '-'}</td>
                      <td>{pass ? <span className="ok">✅ 인정</span> : s.returnedAt ? <span className="no">부족</span> : s.startedAt ? '진행 중' : '시작 전'}</td>
                      <td>{s.score}/{ALL_MISSIONS.length}</td>
                      <td>{logs.filter(l => l.kind === 'talk' || l.kind === 'voice').length}</td>
                      <td>{logs.length}</td>
                      <td>{(s.plan || []).length}개</td>
                      <td><button className="mini" onClick={async e => { e.stopPropagation(); if (confirm(`${s.name} 님을 숨길까요? (시험 기록 정리용)`)) { await setHidden(s, true); read(); } }}>숨기기</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {shown.filter(s => s.id === open).map(s => (
            <section key={s.id} className="detail">
              <h2>{s.sid} {s.name}</h2>
              <div className="cols">
                <div>
                  <h3>📝 세운 계획</h3>
                  <ul className="plain-list">{[...(s.plan || [])].sort((a, b) => a.t - b.t).map(it => <li key={it.id}><b>{hm(it.t)}</b> {actName(it.act, it.note)}</li>)}
                    {!(s.plan || []).length && <li className="small">계획 없음</li>}</ul>
                </div>
                <div>
                  <h3>⏱ 활동 기록</h3>
                  <ul className="plain-list">{Object.values(s.logs || {}).sort((a, b) => a.at - b.at).map((l, i) => (
                    <li key={i}><b>{hm(l.at)}</b> {icon[l.kind] || '•'} {l.label}{l.url && l.kind !== 'voice' && <a href={l.url} target="_blank" rel="noreferrer"> 사진</a>}</li>))}
                  </ul>
                </div>
              </div>
              <h3>🎯 미션 답</h3>
              {ALL_MISSIONS.filter(m => s.done?.[m.id]).map(m => (
                <div className="row" key={m.id}><b>{m.groupName.split(' ')[0]} {m.title}{s.done[m.id].manual ? ' (직접 찾기)' : ''}</b><Answer r={s.done[m.id]} /></div>
              ))}
            </section>
          ))}
          {hidden.length > 0 && (
            <section>
              <h2>숨긴 사람 {hidden.length}명</h2>
              {hidden.map(s => (
                <div className="row" key={s.id}><b>{s.sid} {s.name}</b>
                  <button className="mini" onClick={async () => { await setHidden(s, false); read(); }}>되살리기</button>
                </div>
              ))}
            </section>
          )}
        </>
      )}

      {view === 'mission' && ALL_MISSIONS.map(m => {
        const p = m;
        const rows = shown.filter(s => s.done?.[m.id]);
        return (
          <section key={m.id}>
            <h2>{m.groupName} · {m.title} <small>{rows.length}명</small></h2>
            <p className="question">{m.place ? m.place.mission.q : m.q}</p>
            <div className="answers">
              {rows.map(s => (
                <div className="row" key={s.id}><b>{s.name}</b><Answer r={s.done[p.id]} /></div>
              ))}
            </div>
          </section>
        );
      })}

      {view === 'talk' && TALKS.map(t => {
        const rows = liveMsgs.filter(m => m.room === t.id).sort((a, b) => a.at - b.at);
        return (
          <section key={t.id}>
            <h2>{t.name} <small>{new Set(rows.map(m => m.name)).size}명 · {rows.length}개</small></h2>
            <p className="question">💬 {t.topic}</p>
            <ul className="talk-log">
              {rows.map(m => (
                <li key={m.id}>
                  <span className="who">{m.name} <small>{hm(m.at)}</small></span>
                  {m.kind === 'text' && <p>{m.text}</p>}
                  {m.kind === 'voice' && <audio controls preload="none" src={m.url} />}
                  {m.kind === 'photo' && <a href={m.url} target="_blank" rel="noreferrer"><img className="thumb" src={m.url} alt="" /></a>}
                  <button className="mini" onClick={async () => { if (confirm('이 글을 숨길까요?')) { await hideMessage(m); read(); } }}>숨기기</button>
                </li>
              ))}
              {!rows.length && <li className="small">아직 이야기가 없어요.</li>}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
