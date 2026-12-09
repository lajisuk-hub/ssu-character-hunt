'use client';
import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { PRACTICE, passMinutes, requiredStatus } from '../lib/content';
import { elapsedMin } from '../lib/store';

// 교실에 돌아와 QR(또는 코드)로 도착을 찍는 화면. 앱 안에서도, QR 주소(/back)에서도 같은 화면을 쓴다.
export default function BackCheck({ me, code: given, inApp, onBack, onReturned, onCert }) {
  const [code, setCode] = useState(given || '');
  const [confirmShort, setConfirmShort] = useState(false);
  const [err, setErr] = useState('');
  const [scan, setScan] = useState(false);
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
  const check = (val, force) => {
    if (String(val || '').trim().toUpperCase() !== PRACTICE.backCode) { setErr('코드가 달라요. 교실 QR 아래 적힌 코드를 넣어 주세요.'); return; }
    if (short && !confirmShort && !force) { setConfirmShort(true); return; }
    onReturned(Date.now());
  };
  const submit = e => { e?.preventDefault(); check(code, confirmShort); };
  const onScanned = val => { setScan(false); setCode(val); setErr(''); check(val); };

  return (
    <form className="page center" onSubmit={submit}>
      {inApp && <header className="bar" style={{ alignSelf: 'stretch' }}><button type="button" className="plain" onClick={onBack}>← 돌아가기</button><b>{PRACTICE.room} 도착</b></header>}
      <div className="big-emoji">🏫</div>
      <h1>{PRACTICE.room}에 돌아왔나요?</h1>
      <p className="muted">{me.sid} {me.name} · 지금까지 실습 {mins}분</p>
      {!given && (
        <>
          <button type="button" className="big qr-btn" onClick={() => { setErr(''); setScan(true); }}>📷 교실 QR 찍기</button>
          <p className="small">단추를 누르면 카메라가 열려요. 교실에 붙은 QR을 화면 네모 안에 비추면 저절로 도착이 찍혀요.</p>
          <p className="small or-line">또는 QR 아래 적힌 코드를 넣어 주세요</p>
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
        <button className={given ? 'big' : 'btn-line'} type="submit" disabled={!code.trim()}>✅ 코드로 도착 찍기</button>
      )}
      {scan && <QrScanner onFound={onScanned} onClose={() => setScan(false)} />}
    </form>
  );
}

// QR 속 글자에서 도착 코드를 꺼낸다(주소 /back?c=SSU1212 또는 코드만)
function codeOf(text) {
  const t = String(text || '').trim();
  try { const u = new URL(t); const c = u.searchParams.get('c'); if (c) return c; } catch { /* 주소가 아니면 그대로 */ }
  const m = t.match(/[?&]c=([^&#\s]+)/);
  return m ? decodeURIComponent(m[1]) : t;
}
function decodeCanvas(cv) {
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const img = ctx.getImageData(0, 0, cv.width, cv.height);
  const r = jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' });
  return r?.data || null;
}

// 앱 안 카메라로 교실 QR을 읽는다. 카메라를 못 쓰면 사진을 찍어 읽는다.
function QrScanner({ onFound, onClose }) {
  const video = useRef(null);
  const canvas = useRef(null);
  const [state, setState] = useState('loading');   // loading | live | nocam
  const [msg, setMsg] = useState('');
  const found = useRef(onFound); found.current = onFound;   // 다시 그려져도 카메라를 새로 켜지 않게

  useEffect(() => {
    let stream, raf, stopped = false, last = 0;
    const loop = t => {
      if (stopped) return;
      raf = requestAnimationFrame(loop);
      const v = video.current, cv = canvas.current;
      if (!v || !cv || v.readyState < 2 || t - last < 200) return;
      last = t;
      const w = Math.min(640, v.videoWidth), h = Math.round(v.videoHeight * (w / v.videoWidth));
      if (!w || !h) return;
      cv.width = w; cv.height = h;
      cv.getContext('2d', { willReadFrequently: true }).drawImage(v, 0, 0, w, h);
      const text = decodeCanvas(cv);
      if (text) {
        const c = codeOf(text);
        if (c.toUpperCase() === PRACTICE.backCode) { stopped = true; navigator.vibrate?.(120); found.current(c); }
        else setMsg('교실 QR이 아닌 것 같아요. 교실에 붙은 QR을 비춰 주세요.');
      }
    };
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('none');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (stopped) { stream.getTracks().forEach(t => t.stop()); return; }
        video.current.srcObject = stream;
        await video.current.play().catch(() => {});
        setState('live');
        raf = requestAnimationFrame(loop);
      } catch { if (!stopped) setState('nocam'); }
    })();
    return () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop()); };
  }, []);

  const fromPhoto = async f => {
    setMsg('사진에서 QR을 찾고 있어요…');
    try {
      const bmp = await createImageBitmap(f);
      const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
      const cv = canvas.current;
      cv.width = Math.round(bmp.width * scale); cv.height = Math.round(bmp.height * scale);
      cv.getContext('2d', { willReadFrequently: true }).drawImage(bmp, 0, 0, cv.width, cv.height);
      const text = decodeCanvas(cv);
      const c = text ? codeOf(text) : '';
      if (c.toUpperCase() === PRACTICE.backCode) onFound(c);
      else setMsg(text ? '교실 QR이 아닌 것 같아요. 다시 찍어 주세요.' : 'QR을 찾지 못했어요. QR이 화면에 크고 또렷하게 나오게 다시 찍어 주세요.');
    } catch { setMsg('사진을 읽지 못했어요. 다시 찍어 주세요.'); }
  };

  return (
    <div className="qr-scan" role="dialog" aria-label="교실 QR 찍기">
      <video ref={video} playsInline muted autoPlay />
      <canvas ref={canvas} hidden />
      <div className="qr-top"><button type="button" onClick={onClose}>✕ 닫기</button><span>교실 QR 찍기</span></div>
      {state !== 'nocam' && <div className="qr-box"><i /><i /><i /><i /></div>}
      <div className="qr-bottom">
        <p>{state === 'loading' ? '카메라를 켜고 있어요…' : state === 'live' ? '교실에 붙은 QR을 네모 안에 비춰 주세요. 저절로 찍혀요.' : '카메라를 바로 쓸 수 없어요. 아래 단추로 QR 사진을 찍어 주세요.'}</p>
        {msg && <p className="qr-msg">{msg}</p>}
        <label className="qr-photo">📸 {state === 'nocam' ? 'QR 사진 찍기' : '잘 안 되면 사진으로 찍기'}
          <input type="file" accept="image/*" capture="environment" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) fromPhoto(f); }} />
        </label>
      </div>
    </div>
  );
}
