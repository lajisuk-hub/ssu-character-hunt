'use client';
import { useEffect, useState } from 'react';
import { loadPlayers } from '../../lib/store';

// 「우리들의 사진 전시회」 — 「마음에 드는 공간」(g1~g3)과 「최고의 한 컷」 사진이 올라오는 대로 자동으로 걸린다.
const KEYS = ['g1', 'g2', 'g3', 'bestshot'];

export default function Gallery() {
  const [items, setItems] = useState([]);
  const [show, setShow] = useState(-1);       // 크게 보기(슬라이드) 위치
  const [play, setPlay] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    const read = () => loadPlayers().then(list => {
      const all = list.flatMap(p => KEYS.filter(k => p.done?.[k]?.photo).map(k => ({
        id: `${p.id}-${k}`, name: p.name, at: p.done[k].at || 0, photo: p.done[k].photo,
        title: p.done[k].title || (k === 'bestshot' ? '최고의 한 컷' : ''), note: k === 'bestshot' ? '' : p.done[k].answer || '',
      }))).sort((a, b) => b.at - a.at);
      setItems(all); setErr('');
    }).catch(() => setErr('사진을 불러오지 못했어요. 잠시 뒤 다시 해 볼게요.'));
    read();
    const t = setInterval(read, 10000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!play || !items.length) return;
    const t = setInterval(() => setShow(i => (i + 1) % items.length), 6000);
    return () => clearInterval(t);
  }, [play, items.length]);

  useEffect(() => {
    const key = e => {
      if (show < 0) return;
      if (e.key === 'Escape') { setShow(-1); setPlay(false); }
      if (e.key === 'ArrowRight') setShow(i => (i + 1) % items.length);
      if (e.key === 'ArrowLeft') setShow(i => (i - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [show, items.length]);

  const cur = items[show];
  return (
    <main className="gallery">
      <header className="gallery-head">
        <p className="eyebrow">숭실대학교 · 2026 현장역량강화</p>
        <h1>📸 우리들의 사진 전시회</h1>
        <p>캠퍼스에서 마음에 든 공간에 제목을 붙였어요 · 작품 {items.length}점</p>
        {items.length > 0 && <button className="big" onClick={() => { setShow(0); setPlay(true); }}>▶ 크게 넘겨 보기</button>}
      </header>
      {err && <p className="warn">{err}</p>}
      {!items.length && !err && <p className="empty-note">아직 걸린 사진이 없어요. 실습 앱의 「📸 우리들의 사진 전시회」 미션에서 사진을 올리면 여기에 바로 걸려요.</p>}
      <div className="frames">
        {items.map((it, i) => (
          <figure key={it.id} className="frame" onClick={() => { setShow(i); setPlay(false); }}>
            <img src={it.photo} alt={it.title || '사진'} loading="lazy" />
            <figcaption><b>{it.title || '제목 없음'}</b><span>{it.name}</span>{it.note && <em>{it.note}</em>}</figcaption>
          </figure>
        ))}
      </div>
      {cur && (
        <div className="slide" onClick={() => { setShow(-1); setPlay(false); }}>
          <figure onClick={e => e.stopPropagation()}>
            <img key={cur.id} src={cur.photo} alt={cur.title} />
            <figcaption><b>{cur.title || '제목 없음'}</b><span>{cur.name}</span>{cur.note && <em>{cur.note}</em>}</figcaption>
          </figure>
          <div className="slide-tools" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShow(i => (i - 1 + items.length) % items.length)}>◀</button>
            <button onClick={() => setPlay(p => !p)}>{play ? '⏸ 멈추기' : '▶ 자동 넘기기'}</button>
            <button onClick={() => setShow(i => (i + 1) % items.length)}>▶</button>
            <button onClick={() => { setShow(-1); setPlay(false); }}>✕ 닫기</button>
          </div>
        </div>
      )}
    </main>
  );
}
