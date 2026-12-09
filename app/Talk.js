'use client';
import { useEffect, useRef, useState } from 'react';
import { PRACTICE, VILLAGE_URL } from '../lib/content';
import { loadMessages, postMessage, uploadPhoto, uploadVoice, saveVisit } from '../lib/store';

const hm = t => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const MAX_SEC = 180;
const SHOWN = ['text', 'voice', 'photo'];

// 토론방: 같은 방에 들어온 사람끼리 글·녹음·사진으로 발문에 대한 생각을 나눈다. 3초마다 새 글을 읽는다.
export default function Talk({ room, me, onBack, onPosted }) {
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [rec, setRec] = useState(null);       // { sec }
  const [canRec, setCanRec] = useState(false);
  const recorder = useRef(null);
  const chunks = useRef([]);
  const tick = useRef(null);
  const endRef = useRef(null);
  const count = useRef(0);
  const [stay, setStay] = useState(0);
  const [guide, setGuide] = useState(true);   // 들어올 때마다 이용 방법 안내
  const [leaving, setLeaving] = useState(false); // 나가기 전 확인·안내

  // 머문 시간: 들어온 시각을 기준으로 30초마다 기록(3D 쉼터와 같은 방식) — 모아 보기에서 사람별로 합산
  useEffect(() => {
    const enterAt = Date.now();
    const beat = () => { setStay(Math.floor((Date.now() - enterAt) / 60000)); saveVisit(me.sid, me.name, room.id, enterAt, 'app').catch(() => {}); };
    beat();
    const t = setInterval(beat, 30000);
    const hide = () => { if (document.visibilityState === 'hidden') beat(); };
    document.addEventListener('visibilitychange', hide);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', hide); beat(); };
  }, [room.id, me.sid, me.name]);

  useEffect(() => {
    setCanRec(typeof window !== 'undefined' && !!window.MediaRecorder && !!navigator.mediaDevices?.getUserMedia);
    let alive = true;
    const read = () => loadMessages(room.id).then(l => { if (alive) setMsgs(l.filter(m => SHOWN.includes(m.kind || 'text'))); }).catch(() => {});
    read();
    const t = setInterval(read, 3000);
    return () => { alive = false; clearInterval(t); clearInterval(tick.current); recorder.current?.state === 'recording' && recorder.current.stop(); };
  }, [room.id]);

  useEffect(() => {
    if (msgs.length !== count.current) { count.current = msgs.length; endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }
  }, [msgs.length]);

  async function send(kind, payload, url) {
    const m = await postMessage(room.id, { sid: me.sid, name: me.name, kind, ...payload });
    setMsgs(l => (l.some(x => x.id === m.id) ? l : [...l, m]));
    onPosted(kind, url);
  }

  async function sendText(e) {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    setBusy('text'); setErr('');
    try { await send('text', { text: t }); setText(''); }
    catch { setErr('보내지 못했어요. 인터넷을 확인해 주세요.'); }
    setBusy('');
  }

  async function startRec() {
    setErr('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      chunks.current = [];
      r.ondataavailable = e => e.data.size && chunks.current.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        clearInterval(tick.current);
        const sec = Math.round((Date.now() - r.startedAt) / 1000);
        setRec(null);
        if (r.cancelled || sec < 1) return;
        const blob = new Blob(chunks.current, { type: r.mimeType || type || 'audio/webm' });
        setBusy('voice');
        try { const url = await uploadVoice(me.sid, me.name, room.id, blob); await send('voice', { url, sec }, url); }
        catch { setErr('녹음을 올리지 못했어요. 인터넷을 확인해 주세요.'); }
        setBusy('');
      };
      r.startedAt = Date.now();
      r.start();
      recorder.current = r;
      setRec({ sec: 0 });
      tick.current = setInterval(() => {
        const sec = Math.round((Date.now() - r.startedAt) / 1000);
        setRec({ sec });
        if (sec >= MAX_SEC && r.state === 'recording') r.stop();
      }, 500);
    } catch { setErr('마이크를 쓸 수 없어요. 휴대폰 설정에서 마이크를 허락해 주세요.'); }
  }
  const stopRec = cancel => { const r = recorder.current; if (r?.state === 'recording') { r.cancelled = cancel; r.stop(); } };

  async function sendPhoto(file) {
    setBusy('photo'); setErr('');
    try { const url = await uploadPhoto(me.sid, me.name, `talk-${room.id}`, file); await send('photo', { url }, url); }
    catch { setErr('사진을 올리지 못했어요.'); }
    setBusy('');
  }

  const people = [...new Set(msgs.map(m => m.name))];
  const mineCount = msgs.filter(m => m.sid === me.sid && m.name === me.name).length;

  return (
    <div className="talk">
      <header className="talk-head">
        <div className="bar"><button className="exit-btn" onClick={() => setLeaving(true)}>🚪 나가기</button><b>{room.name}</b><button className="plain" onClick={() => setGuide(true)}>❔ 방법</button></div>
        <div className="topic"><span className="tag">발문</span><p>{room.topic}</p></div>
        <div className="talk-tools">
          <a className="link-btn" href={`${VILLAGE_URL}?ssu=1&room=${room.id}&sid=${encodeURIComponent(me.sid)}&name=${encodeURIComponent(me.name)}`} target="_blank" rel="noreferrer">🏡 3D 쉼터로 들어가기</a>
          <span className="small">👥 {people.length}명 · ⏱ 머문 시간 {stay}분</span>
        </div>
        <p className="small">📌 {PRACTICE.wrapNotice} 서로의 생각에 이어서 답해 주세요. 3D 쉼터에서 쓴 글도 여기에 함께 보여요.</p>
      </header>

      {guide && (
        <div className="alarm" role="dialog" aria-label="토론 쉼터 이용 방법" onClick={() => setGuide(false)}>
          <div className="alarm-card talk-guide" onClick={e => e.stopPropagation()}>
            <h2>💬 토론 쉼터 이용 방법</h2>
            <p className="tg-topic"><b>{room.name}</b><br />{room.topic}</p>
            <ol>
              <li><b>위의 질문(발문)</b>을 읽고 떠오르는 생각을 나눠요.</li>
              <li>맨 아래 칸에 <b>글을 적고 「보내기」</b>를 눌러요. <b>글 하나만 남겨도 미션 완료</b>예요.</li>
              <li>말로 하고 싶으면 <b>🎤</b>를 눌러 녹음해요(최대 3분). 사진은 <b>📷</b>로 올려요.</li>
              <li>다른 분의 글을 읽고 <b>이어서 답</b>해 주세요. 3초마다 새 글이 보여요.</li>
              <li><b>🏡 3D 쉼터로 들어가기</b>를 누르면 캐릭터로 걸어 다니며 이야기할 수 있어요. 거기서 쓴 글도 여기에 함께 보여요.</li>
              <li>이 방에 <b>머문 시간</b>이 기록돼요.</li>
              <li><b>퇴장하려면</b> 왼쪽 위 <b>「🚪 나가기」</b>를 누르고 <b>「네, 나갈게요」</b>를 눌러요. 쓴 글과 머문 시간은 그대로 남고, 언제든 다시 들어올 수 있어요.</li>
            </ol>
            <p className="small">📌 {PRACTICE.wrapNotice}</p>
            <button className="big" onClick={() => setGuide(false)}>알겠어요, 들어갈게요</button>
          </div>
        </div>
      )}

      {leaving && (
        <div className="alarm" role="dialog" aria-label="토론방 나가기" onClick={() => setLeaving(false)}>
          <div className="alarm-card" onClick={e => e.stopPropagation()}>
            <div className="big-emoji">🚪</div>
            <h2>토론방에서 나갈까요?</h2>
            <p>이 방에 <b>{stay}분</b> 머물렀어요.{mineCount ? ` 내가 남긴 글·녹음·사진 ${mineCount}개는 그대로 남아요.` : ''}</p>
            {mineCount ? <p className="good">✅ 이 토론방 미션은 완료됐어요.</p>
              : <p className="warn">아직 이 방에 글을 남기지 않았어요. 글 하나를 남겨야 미션이 완료돼요.</p>}
            <p className="small">나간 뒤에도 「💬 토론」 탭이나 「📋 오늘 일정」에서 언제든 다시 들어올 수 있어요.</p>
            <button className="big" onClick={onBack}>네, 나갈게요</button>
            <button className="btn-line" onClick={() => setLeaving(false)}>{mineCount ? '조금 더 있을게요' : '글 남기고 나갈게요'}</button>
          </div>
        </div>
      )}

      <ul className="msgs">
        {msgs.length === 0 && <li className="small center-text">아직 아무도 이야기하지 않았어요. 첫 생각을 남겨 주세요!</li>}
        {msgs.map(m => {
          const mine = m.sid === me.sid && m.name === me.name;
          return (
            <li key={m.id} className={mine ? 'mine' : ''}>
              {!mine && <b>{m.name}{m.src === '3d' ? ' 🏡' : ''}</b>}
              <div className="bubble">
                {m.kind === 'text' && <p>{m.text}</p>}
                {m.kind === 'voice' && <audio controls preload="none" src={m.url} />}
                {m.kind === 'photo' && <a href={m.url} target="_blank" rel="noreferrer"><img src={m.url} alt="올린 사진" /></a>}
              </div>
              <small>{hm(m.at)}{m.kind === 'voice' ? ` · 🎤 ${m.sec}초` : ''}</small>
            </li>
          );
        })}
        <li ref={endRef} className="end" />
      </ul>

      <footer className="talk-input">
        {err && <p className="warn">{err}</p>}
        {busy === 'voice' && <p className="small">녹음을 올리고 있어요…</p>}
        {rec ? (
          <div className="rec-bar">
            <span className="rec-dot" /> 녹음 중 {Math.floor(rec.sec / 60)}:{String(rec.sec % 60).padStart(2, '0')} <small>(최대 3분)</small>
            <button onClick={() => stopRec(true)} className="ghost">취소</button>
            <button onClick={() => stopRec(false)}>보내기</button>
          </div>
        ) : (
          <form onSubmit={sendText}>
            {canRec && <button type="button" className="icon" aria-label="녹음하기" onClick={startRec} disabled={!!busy}>🎤</button>}
            <label className="icon" aria-label="사진 올리기">📷
              <input type="file" accept="image/*" capture="environment" disabled={!!busy} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) sendPhoto(f); }} />
            </label>
            <input value={text} onChange={e => setText(e.target.value)} placeholder="내 생각을 적어 주세요" maxLength={1000} />
            <button disabled={!text.trim() || !!busy}>보내기</button>
          </form>
        )}
      </footer>
    </div>
  );
}
