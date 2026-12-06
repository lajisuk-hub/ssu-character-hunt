'use client';
import { useEffect, useState } from 'react';
import { PRACTICE } from '../../lib/content';
import { cleanName, cleanSid, loadPlayer, mergePlayer, savePlayer } from '../../lib/store';
import { readLocal, writeLocal } from '../Game';
import BackCheck from '../BackCheck';
import Certificate from '../Certificate';

// 교실 QR이 여는 주소: /back?c=코드
// 휴대폰 카메라로 찍으면 설치한 앱이 아니라 브라우저가 열릴 수 있어서, 기록이 없으면 학번·이름으로 찾는다.
export default function Back() {
  const [code, setCode] = useState(null);
  const [me, setMe] = useState(null);
  const [ready, setReady] = useState(false);
  const [sid, setSid] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [cert, setCert] = useState(false);

  useEffect(() => {
    setCode(new URLSearchParams(location.search).get('c') || '');
    const s = readLocal();
    if (s?.sid) {
      setMe(s);
      loadPlayer(s.sid, s.name).then(sv => { if (sv) setMe(prev => { const m = mergePlayer(sv, prev); writeLocal(m); return m; }); }).catch(() => {}).finally(() => setReady(true));
    } else setReady(true);
  }, []);

  if (!ready) return <div className="page center"><p className="muted">기록을 찾고 있어요…</p></div>;

  if (!me) {
    return (
      <form className="page center start" onSubmit={async e => {
        e.preventDefault(); setErr('');
        try {
          const sv = await loadPlayer(cleanSid(sid), cleanName(name));
          if (!sv) { setErr('이 학번·이름으로 시작한 기록이 없어요. 실습 때 넣은 그대로 넣어 주세요.'); return; }
          writeLocal(sv); setMe(sv);
        } catch { setErr('인터넷이 약해요. 다시 눌러 주세요.'); }
      }}>
        <div className="big-emoji">🏫</div>
        <h1>{PRACTICE.room} 도착 확인</h1>
        <p className="muted">실습을 시작할 때 넣은 학번과 이름을 넣어 주세요.</p>
        <label>학번<input value={sid} onChange={e => setSid(e.target.value)} inputMode="numeric" /></label>
        <label>이름<input value={name} onChange={e => setName(e.target.value)} /></label>
        {err && <p className="warn">{err}</p>}
        <button className="big" disabled={!cleanSid(sid) || !cleanName(name)}>기록 찾기</button>
      </form>
    );
  }

  if (cert) return <Certificate me={me} onName={n => { const m = { ...me, certName: n }; setMe(m); writeLocal(m); }} onBack={() => setCert(false)} />;

  return (
    <BackCheck me={me} code={code && code.toUpperCase() === PRACTICE.backCode ? code : ''}
      onBack={() => { location.href = '/'; }}
      onCert={() => setCert(true)}
      onReturned={async at => {
        const next = { ...me, returnedAt: me.returnedAt || at };
        setMe(next); writeLocal(next);
        try { const row = await savePlayer(next); const m = mergePlayer(row, next); setMe(m); writeLocal(m); }
        catch { setErr('인터넷이 약해요. 화면을 닫지 말고 잠시 뒤 다시 열어 주세요.'); }
      }} />
  );
}
