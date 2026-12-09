'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { postMessage, loadMessages } from '../lib/store';

// 오른쪽 아래 「관리자에게 문의」 채팅(원장님 12-09). 글은 토론방과 같은 표에 room 'ask'로 남고,
// 관리자 화면 「🙋 문의」 탭에서 보고 답한다. 답은 to: 학번 으로 남겨 그 사람에게만 보인다.
const HIDE_ON = ['/admin', '/answers', '/gallery', '/board', '/qr', '/guide'];
const readMe = () => { try { return JSON.parse(localStorage.getItem('ssu-practice-player') || 'null'); } catch { return null; } };
const mine = (m, me) => (m.sid === me.sid && m.name === me.name && !m.admin) || (m.admin && m.to === `${me.sid}_${me.name}`);

export default function AskAdmin() {
  const path = usePathname();
  const [me, setMe] = useState(null);
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [seen, setSeen] = useState(0);
  const end = useRef(null);

  useEffect(() => { const f = () => setMe(readMe()); f(); const t = setInterval(f, 3000); return () => clearInterval(t); }, []);
  const read = () => me && loadMessages('ask').then(l => setRows(l.filter(m => mine(m, me)).sort((a, b) => a.at - b.at))).catch(() => {});
  useEffect(() => { if (!me) return; read(); const t = setInterval(read, open ? 8000 : 30000); return () => clearInterval(t); }, [me?.sid, me?.name, open]);
  useEffect(() => { if (open) { setSeen(rows.length); end.current?.scrollIntoView({ block: 'end' }); } }, [open, rows.length]);

  if (!me?.sid || HIDE_ON.some(p => path?.startsWith(p))) return null;
  const unread = rows.slice(seen).some(m => m.admin);

  async function send(e) {
    e.preventDefault();
    const t = text.trim(); if (!t || busy) return;
    setBusy(true);
    try { await postMessage('ask', { kind: 'text', text: t.slice(0, 500), sid: me.sid, name: me.name }); setText(''); await read(); }
    catch { alert('보내지 못했어요. 잠시 뒤 다시 눌러 주세요.'); }
    setBusy(false);
  }

  return open ? (
    <div className="ask-panel">
      <header><b>🙋 관리자에게 문의</b><button onClick={() => setOpen(false)} aria-label="닫기">✕</button></header>
      <div className="ask-log">
        <p className="ask-hello">궁금한 점이나 안 되는 것을 남겨 주세요. 관리자가 보고 바로 답해 드려요.</p>
        {rows.map(m => <p key={m.id} className={m.admin ? 'from-admin' : 'from-me'}>{m.admin && <small>관리자</small>}{m.text}</p>)}
        <i ref={end} />
      </div>
      <form onSubmit={send}>
        <input value={text} onChange={e => setText(e.target.value)} maxLength={500} placeholder="여기에 적어 주세요" />
        <button disabled={busy || !text.trim()}>보내기</button>
      </form>
    </div>
  ) : (
    <button className="ask-fab" onClick={() => setOpen(true)}>🙋 관리자 문의{unread && <i className="ask-dot" />}</button>
  );
}
