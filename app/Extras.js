'use client';
import { useEffect, useRef, useState } from 'react';

const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// 짝 토론 녹음기 — 최대 maxSec초. 녹음이 안 되는 휴대폰은 「녹음 파일 올리기」로 대신한다.
export function Recorder({ maxSec = 1200, onBlob }) {
  const [can, setCan] = useState(false);
  const [sec, setSec] = useState(null);       // 녹음 중이면 숫자
  const [url, setUrl] = useState('');
  const [err, setErr] = useState('');
  const rec = useRef(null);
  const chunks = useRef([]);
  const tick = useRef(null);
  const lock = useRef(null);                  // 화면 꺼짐 방지(Wake Lock)
  const [hiddenWarn, setHiddenWarn] = useState(false);

  // 녹음하는 동안 화면이 저절로 꺼지지 않게 붙잡아 둔다(아이폰 16.4+·안드로이드 크롬).
  async function holdScreen() {
    try { if (navigator.wakeLock && !lock.current) { lock.current = await navigator.wakeLock.request('screen'); lock.current.addEventListener?.('release', () => { lock.current = null; }); } } catch { /* 안 되는 기기는 안내 문구로 대신 */ }
  }
  function releaseScreen() { try { lock.current?.release(); } catch { /* 무시 */ } lock.current = null; }

  useEffect(() => {
    setCan(!!window.MediaRecorder && !!navigator.mediaDevices?.getUserMedia);
    // 다른 앱을 보고 돌아오면 화면 붙잡기를 다시 건다. 녹음 중 화면이 가려졌으면 알려 준다.
    const onVis = () => {
      if (rec.current?.state !== 'recording') return;
      if (document.visibilityState === 'visible') holdScreen(); else setHiddenWarn(true);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => { document.removeEventListener('visibilitychange', onVis); clearInterval(tick.current); releaseScreen(); if (rec.current?.state === 'recording') rec.current.stop(); };
  }, []);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  function done(blob) {
    setUrl(URL.createObjectURL(blob));
    onBlob(blob);
  }

  async function start() {
    setErr(''); setHiddenWarn(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      holdScreen();
      const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
      const r = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 32000 } : undefined);
      chunks.current = [];
      r.ondataavailable = e => e.data.size && chunks.current.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        clearInterval(tick.current);
        releaseScreen();
        setSec(null);
        done(new Blob(chunks.current, { type: r.mimeType || 'audio/webm' }));
      };
      // 휴대폰이 마이크를 놓아 버리면(화면 꺼짐 등) 거기까지 녹음된 것을 저장한다.
      stream.getAudioTracks().forEach(t => t.addEventListener('ended', () => { if (r.state === 'recording') { setHiddenWarn(true); r.stop(); } }));
      r.start(1000);
      rec.current = r;
      setSec(0);
      const t0 = Date.now();
      tick.current = setInterval(() => {
        const s = Math.floor((Date.now() - t0) / 1000);
        setSec(s);
        if (s >= maxSec && r.state === 'recording') r.stop();
      }, 500);
    } catch { setErr('마이크를 쓸 수 없어요. 아래 「녹음 파일 올리기」로 휴대폰 녹음 앱 파일을 올려 주세요.'); }
  }

  return (
    <div className="recorder">
      {sec != null ? (
        <button className="big rec-on" onClick={() => rec.current?.stop()}>⏹ 녹음 끝내기 · {mmss(sec)} / {mmss(maxSec)}</button>
      ) : can ? (
        <button className="big" onClick={start}>{url ? '🎙 다시 녹음하기' : '🎙 녹음 시작'}</button>
      ) : null}
      {url && sec == null && <audio controls src={url} />}
      <label className="file small-file">
        📁 녹음 파일 올리기(휴대폰 녹음 앱으로 녹음했을 때)
        <input type="file" accept="audio/*" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) done(f); }} />
      </label>
      {err && <p className="warn">{err}</p>}
      {hiddenWarn && <p className="warn">녹음 중에 화면이 꺼졌거나 다른 앱으로 넘어갔어요. 녹음이 중간에 끊겼을 수 있으니, 끝낸 뒤 꼭 다시 들어 보세요. 끊겼다면 휴대폰 녹음 앱으로 녹음해 「녹음 파일 올리기」를 써 주세요.</p>}
      <p className="small">최대 {Math.round(maxSec / 60)}분까지 녹음돼요. 녹음하는 동안 화면이 꺼지지 않게 해 두었어요. 다른 앱으로 넘어가지 말고 이 화면을 켜 두세요.</p>
    </div>
  );
}

// 손가락으로 그리는 그림판 — 그린 게 있으면 onChange(true)
export function DrawPad({ padRef, onChange }) {
  const cv = useRef(null);
  const drawing = useRef(false);
  const [color, setColor] = useState('#2b4c9b');
  const colors = ['#2b4c9b', '#e2574c', '#f2a93b', '#3d9a5b', '#8a5cc7', '#333333'];

  useEffect(() => {
    const c = cv.current;
    const w = c.clientWidth;
    c.width = w * 2; c.height = w * 2 * 0.75;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.lineCap = 'round'; g.lineJoin = 'round';
    padRef.current = {
      blob: () => new Promise(r => c.toBlob(r, 'image/png')),
      clear: () => { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); onChange(false); },
    };
  }, [padRef, onChange]);

  const pt = e => { const r = cv.current.getBoundingClientRect(); return [(e.clientX - r.left) * (cv.current.width / r.width), (e.clientY - r.top) * (cv.current.height / r.height)]; };
  const down = e => {
    e.preventDefault(); cv.current.setPointerCapture?.(e.pointerId);
    drawing.current = true;
    const g = cv.current.getContext('2d'); const [x, y] = pt(e);
    g.strokeStyle = color; g.lineWidth = 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.1, y + 0.1); g.stroke();
    onChange(true);
  };
  const move = e => { if (!drawing.current) return; const g = cv.current.getContext('2d'); const [x, y] = pt(e); g.lineTo(x, y); g.stroke(); };
  const up = () => { drawing.current = false; };

  return (
    <div className="drawpad">
      <canvas ref={cv} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} style={{ touchAction: 'none' }} />
      <div className="chips">
        {colors.map(c => <button key={c} className={color === c ? 'on swatch' : 'swatch'} style={{ background: c }} onClick={() => setColor(c)} aria-label="색 고르기" />)}
        <button onClick={() => padRef.current?.clear()}>🧽 지우기</button>
      </div>
    </div>
  );
}
