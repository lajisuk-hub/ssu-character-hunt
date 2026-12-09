'use client';
import { useEffect, useRef, useState } from 'react';
import { loadPlayers } from '../../lib/store';

// 「우리들의 사진 전시회」 — 「마음에 드는 공간」(g1~g3)과 「최고의 한 컷」 사진이 올라오는 대로 자동으로 걸린다.
// 미술관처럼: 금빛 액자를 옆으로 나란히 걸고, 밀어서 가운데 온 작품이 크게 보인다(커버플로). 「모아 보기」로 한눈에.
const KEYS = ['g1', 'g2', 'g3', 'bestshot'];

function Art({ it, big }) {
  return (
    <figure className={`art${big ? ' art-big' : ''}`}>
      <div className="art-frame">
        <div className="art-mat"><img src={it.photo} alt={it.title || '사진'} loading={big ? 'eager' : 'lazy'} draggable={false} /></div>
      </div>
      <figcaption className="plaque">
        <b>{it.title || '제목 없음'}</b>
        <span>{it.name}</span>
        {it.note && <em>{it.note}</em>}
      </figcaption>
    </figure>
  );
}

export default function Gallery() {
  const [items, setItems] = useState([]);
  const [idx, setIdx] = useState(0);
  const [play, setPlay] = useState(false);
  const [grid, setGrid] = useState(false);
  const [err, setErr] = useState('');
  const track = useRef(null);
  const idxRef = useRef(0); idxRef.current = idx;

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

  const go = i => {
    const n = items.length; if (!n) return;
    const j = (i + n) % n;
    const el = track.current?.children[j];
    if (el && track.current) track.current.scrollTo({ left: el.offsetLeft - (track.current.clientWidth - el.clientWidth) / 2, behavior: 'smooth' });
    setIdx(j);
  };

  // 손가락으로 밀어 넘기면 가운데 온 작품을 「지금 작품」으로
  const onScroll = () => {
    const tr = track.current; if (!tr) return;
    const mid = tr.scrollLeft + tr.clientWidth / 2;
    let best = 0, gap = Infinity;
    [...tr.children].forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.clientWidth / 2 - mid); if (d < gap) { gap = d; best = i; } });
    if (best !== idxRef.current) setIdx(best);
  };

  useEffect(() => {
    if (!play || items.length < 2 || grid) return;
    const t = setInterval(() => go(idxRef.current + 1), 6000);
    return () => clearInterval(t);
  }, [play, items.length, grid]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const key = e => {
      if (grid) return;
      if (e.key === 'ArrowRight') go(idxRef.current + 1);
      if (e.key === 'ArrowLeft') go(idxRef.current - 1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }); // 매번 최신 items로

  const full = () => {
    const d = document;
    if (d.fullscreenElement) d.exitFullscreen?.(); else d.documentElement.requestFullscreen?.().catch(() => {});
  };

  return (
    <main className="museum">
      <header className="museum-head">
        <p className="eyebrow">숭실대학교 · 2026 현장역량강화</p>
        <h1>우리들의 사진 전시회</h1>
        <p className="sub">캠퍼스에서 마음에 든 공간에 제목을 붙였어요 · 작품 {items.length}점</p>
        {items.length > 0 && (
          <div className="museum-tools">
            <button className={!grid ? 'on' : ''} onClick={() => { setGrid(false); setTimeout(() => go(idxRef.current), 50); }}>🖼 넘겨 보기</button>
            <button className={grid ? 'on' : ''} onClick={() => { setGrid(true); setPlay(false); }}>▦ 모아 보기</button>
            {!grid && <button onClick={() => setPlay(p => !p)}>{play ? '⏸ 멈추기' : '▶ 자동 넘기기'}</button>}
            <button onClick={full}>⛶ 전체 화면</button>
          </div>
        )}
      </header>
      {err && <p className="warn">{err}</p>}
      {!items.length && !err && <p className="empty-note">아직 걸린 사진이 없어요. 실습 앱의 「📸 우리들의 사진 전시회」 미션에서 사진을 올리면 여기에 바로 걸려요.</p>}

      {items.length > 0 && !grid && (
        <section className="hall">
          <div className="track" ref={track} onScroll={onScroll} onPointerDown={() => setPlay(false)}>
            {items.map((it, i) => (
              <div key={it.id} className={`slot${i === idx ? ' on' : Math.abs(i - idx) === 1 ? ' near' : ''}`} onClick={() => i !== idx && go(i)}>
                <Art it={it} big />
              </div>
            ))}
          </div>
          {items.length > 1 && <>
            <button className="nav prev" onClick={() => go(idx - 1)} aria-label="이전 작품">‹</button>
            <button className="nav next" onClick={() => go(idx + 1)} aria-label="다음 작품">›</button>
          </>}
          <p className="count">{idx + 1} / {items.length} <span>· 옆으로 밀어서 넘겨 보세요</span></p>
          <div className="thumbs">
            {items.map((it, i) => (
              <button key={it.id} className={i === idx ? 'on' : ''} onClick={() => { setPlay(false); go(i); }}><img src={it.photo} alt="" /></button>
            ))}
          </div>
        </section>
      )}

      {items.length > 0 && grid && (
        <div className="wall">
          {items.map((it, i) => (
            <div key={it.id} className="wall-item" onClick={() => { setGrid(false); setIdx(i); setTimeout(() => go(i), 60); }}>
              <Art it={it} />
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
