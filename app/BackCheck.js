'use client';
import { useState } from 'react';
import { PRACTICE, passMinutes, requiredStatus } from '../lib/content';
import { elapsedMin } from '../lib/store';

// 교실에 돌아와 QR(또는 코드)로 도착을 찍는 화면. 앱 안에서도, QR 주소(/back)에서도 같은 화면을 쓴다.
export default function BackCheck({ me, code: given, inApp, onBack, onReturned, onCert }) {
  const [code, setCode] = useState(given || '');
  const [confirmShort, setConfirmShort] = useState(false);
  const [err, setErr] = useState('');
  const goal = passMinutes();

  if (!me.startedAt) {
    return (
      <div className="page center">
        <h1>아직 실습을 시작하지 않았어요</h1>
        <p className="muted">먼저 「실습 시작」을 눌러 주세요.</p>
        {onBack && <button className="big" onClick={onBack}>돌아가기</button>}
      </div>
    );
  }

  if (me.returnedAt) {
    const mins = elapsedMin(me);
    const missing = requiredStatus(me.done).filter(r => !r.ok);
    const ok = mins >= goal && !missing.length;
    return (
      <div className="page center">
        <div className="big-emoji">{ok ? '🎉' : '🏫'}</div>
        <h1>{ok ? '실습 인정!' : '도착을 확인했어요'}</h1>
        <p className="muted">{me.sid} {me.name} · 실습 {mins}분 (인정 기준 {goal}분)</p>
        {ok ? <button className="big" onClick={onCert}>🎓 실습 인정 패스 증명서 보기</button>
          : <>
            {mins < goal && <p className="warn">인정 기준에 {goal - mins}분 모자라요. 진행하시는 교수님께 말씀해 주세요.</p>}
            {missing.length > 0 && <p className="warn">아직 안 한 필수 미션: {missing.map(r => r.label).join(', ')} — 앱으로 돌아가 마저 하면 증명서가 나와요.</p>}
          </>}
        {onBack && <button className="btn-sub" onClick={onBack}>앱으로 돌아가기</button>}
      </div>
    );
  }

  const mins = elapsedMin(me);
  const missingNow = requiredStatus(me.done).filter(r => !r.ok);
  const short = mins < goal || missingNow.length > 0;
  const submit = e => {
    e?.preventDefault();
    if (code.trim().toUpperCase() !== PRACTICE.backCode) { setErr('코드가 달라요. 교실 QR 아래 적힌 코드를 넣어 주세요.'); return; }
    if (short && !confirmShort) { setConfirmShort(true); return; }
    onReturned(Date.now());
  };

  return (
    <form className="page center" onSubmit={submit}>
      {inApp && <header className="bar" style={{ alignSelf: 'stretch' }}><button type="button" className="plain" onClick={onBack}>← 돌아가기</button><b>{PRACTICE.room} 도착</b></header>}
      <div className="big-emoji">🏫</div>
      <h1>{PRACTICE.room}에 돌아왔나요?</h1>
      <p className="muted">{me.sid} {me.name} · 지금까지 실습 {mins}분</p>
      {!given && (
        <>
          <p className="small">휴대폰 카메라로 교실 QR을 찍거나, QR 아래 적힌 코드를 넣어 주세요.</p>
          <label style={{ width: '100%' }}><input value={code} onChange={e => { setCode(e.target.value); setErr(''); }} placeholder="도착 코드" autoCapitalize="characters" /></label>
        </>
      )}
      {err && <p className="warn">{err}</p>}
      {confirmShort ? (
        <>
          {mins < goal && <p className="warn">아직 인정 기준({goal}분)에 {goal - mins}분 모자라요.</p>}
          {missingNow.length > 0 && <p className="warn">아직 안 한 필수 미션: {missingNow.map(r => r.label).join(', ')}</p>}
          <p className="warn">지금 끝내면 패스 증명서가 나오지 않아요.</p>
          <button className="big" type="submit">그래도 지금 끝내기</button>
          <button type="button" className="btn-sub" onClick={() => setConfirmShort(false)}>조금 더 실습하기</button>
        </>
      ) : (
        <button className="big" type="submit" disabled={!code.trim()}>✅ 도착 찍기</button>
      )}
    </form>
  );
}
