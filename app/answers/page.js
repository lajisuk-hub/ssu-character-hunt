'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { loadPlayers } from '../../lib/store';
import { ALL_PLACES } from '../../lib/content';

// 「함께 보는 답」 — 마무리 시간에 화면에 띄우는 멘티미터식 답 모음.
// 학생회관·숭실마루 미션 답이 올라오는 대로 글자 효과와 함께 나타난다. ?demo=1 은 예시 답.
const ROOMS = ['student', 'maru'].map(id => {
  const p = ALL_PLACES.find(x => x.id === id);
  return { id, place: p.name, q: p.mission.q };
});
const COLORS = ['#ff8a65', '#4fc3f7', '#ffd54f', '#81c784', '#ba68c8', '#f06292', '#4db6ac', '#9575cd', '#ffb74d', '#64b5f6'];

const DEMO = {
  student: ['교수님들이 현장을 정말 잘 아세요', '함께 공부하는 동기들', '현장과 이론을 잇는 수업', '따뜻한 교수님', '서로 배우는 분위기', '현장 교사들의 열정', '동기들과의 끈끈함', '실천 중심 수업', '교수님의 따뜻한 피드백'],
  maru: ['캠퍼스 실습 활동', '동기들과 밤샘 토론', '발표 준비하던 날', '현장 사례 나눔', '첫 학술대회 발표', '동기들과 함께한 캠퍼스 산책', '교수님과의 면담', '토론 수업'],
};

// 한국어 낱말 뽑기 — 조사·어미를 대강 떼고 두 글자 이상만
const TAILS = ['으로부터', '했던', '하던', '하는', '세요', '해서', '이고', '에서는', '이라서', '입니다', '이에요', '했어요', '해요', '에서', '으로', '에게', '까지', '부터', '처럼', '이랑', '하고', '들의', '들이', '들과', '들을', '이다', '예요', '은', '는', '이', '가', '을', '를', '에', '의', '와', '과', '도', '로', '만', '요', '다', '들', '던', '한'];
const STOP = new Set(['그리고', '정말', '너무', '가장', '제일', '우리', '저는', '나는', '것이', '같아요', '있는', '하는', '있어요', '생각', '합니다', '같은', '그런', '이런', '모든', '많이', '함께', '잇는', '있던', '되는', '좋은', '좋았던', '아세', '하세', '계세']);
function words(texts) {
  const cnt = {};
  texts.forEach(t => {
    const seen = new Set();
    String(t).split(/[^가-힣A-Za-z0-9]+/).forEach(w => {
      let x = w.trim();
      for (let k = 0; k < 2; k++) for (const tail of TAILS) if (x.length - tail.length >= 2 && x.endsWith(tail)) { x = x.slice(0, -tail.length); break; }
      if (x.length < 2 || STOP.has(x) || seen.has(x)) return;
      seen.add(x); cnt[x] = (cnt[x] || 0) + 1;
    });
  });
  return Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 40);
}
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export default function Answers() {
  const [all, setAll] = useState({ student: [], maru: [] });
  const [room, setRoom] = useState('student');
  const [mode, setMode] = useState('cards');   // cards 말풍선 · cloud 낱말 구름 · one 하나씩 크게
  const [swap, setSwap] = useState(false);      // 두 질문 번갈아
  const [err, setErr] = useState('');
  const [demo, setDemo] = useState(null);     // null = 아직 주소를 안 읽음
  const [loaded, setLoaded] = useState(false);
  const seen = useRef(new Set());
  const [fresh, setFresh] = useState(new Set());

  useEffect(() => { const d = new URLSearchParams(location.search).get('demo'); setDemo(d === null ? false : d === 'live' ? 'live' : true); }, []);

  useEffect(() => {
    if (demo === null) return;
    const t0 = Date.now();
    const read = async () => {
      try {
        let next;
        if (demo) {
          // demo=live 는 예시 답이 2.5초마다 하나씩 들어온다(시연용)
          const upto = demo === 'live' ? Math.floor((Date.now() - t0) / 2500) + 1 : 99;
          next = Object.fromEntries(ROOMS.map(r => [r.id, DEMO[r.id].slice(0, upto).map((t, i) => ({ id: `${r.id}-d${i}`, name: `예시${i + 1}`, text: t, at: i }))]));
        } else {
          const list = await loadPlayers();
          next = Object.fromEntries(ROOMS.map(r => [r.id, list
            .filter(p => (p.done?.[r.id]?.answer || '').trim())
            .map(p => ({ id: `${p.id}-${r.id}`, name: p.name, text: p.done[r.id].answer.trim(), at: p.done[r.id].at || 0 }))
            .sort((a, b) => a.at - b.at)]));
        }
        const newly = new Set();
        Object.values(next).flat().forEach(a => { if (seen.current.size && !seen.current.has(a.id)) newly.add(a.id); });
        Object.values(next).flat().forEach(a => seen.current.add(a.id));
        if (!seen.current.size) Object.values(next).flat().forEach(a => seen.current.add(a.id));
        if (newly.size) setFresh(prev => new Set([...prev, ...newly])); setAll(next); setErr(''); setLoaded(true);
      } catch { setErr('답을 불러오지 못했어요. 잠시 뒤 다시 해 볼게요.'); }
    };
    read();
    const t = setInterval(read, demo === 'live' ? 1000 : 5000);
    return () => clearInterval(t);
  }, [demo]);

  useEffect(() => {
    if (!swap) return;
    const t = setInterval(() => setRoom(r => (r === 'student' ? 'maru' : 'student')), 25000);
    return () => clearInterval(t);
  }, [swap]);

  const cur = ROOMS.find(r => r.id === room);
  const list = all[room] || [];

  return (
    <main className="answers">
      <header className="ans-head">
        <div className="ans-tabs">
          {ROOMS.map(r => (
            <button key={r.id} className={room === r.id ? 'on' : ''} onClick={() => { setRoom(r.id); setSwap(false); }}>{r.place} · {all[r.id]?.length || 0}명</button>
          ))}
          <button className={swap ? 'on' : ''} onClick={() => setSwap(s => !s)}>🔁 번갈아 보기</button>
          <span className="sep" />
          {[['cards', '💬 말풍선'], ['cloud', '☁️ 낱말 구름'], ['one', '🔦 하나씩 크게']].map(([k, t]) => (
            <button key={k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}>{t}</button>
          ))}
        </div>
        <p className="ans-place">{cur.place}에서 받은 질문{demo && ' (예시 답)'}</p>
        <h1 key={room} className="ans-q">{cur.q}</h1>
      </header>
      {err && <p className="warn">{err}</p>}
      {loaded && !list.length && !err && <p className="ans-empty">아직 올라온 답이 없어요. 학생들이 「{cur.place}」 미션에 답하면 여기에 바로 나타나요.</p>}
      {list.length > 0 && mode === 'cards' && <Cards key={room} list={list} fresh={fresh} />}
      {list.length > 0 && mode === 'cloud' && <Cloud key={room} list={list} />}
      {list.length > 0 && mode === 'one' && <One key={room} list={list} />}
    </main>
  );
}

function Cards({ list, fresh }) {
  return (
    <div className="ans-cards">
      {list.map((a, i) => {
        const h = hash(a.id);
        return (
          <div key={a.id} className={`ans-card${fresh.has(a.id) ? ' fresh' : ''}`}
            style={{ '--c': COLORS[h % COLORS.length], '--r': `${(h % 7) - 3}deg`, '--d': `${Math.min(i, 30) * 0.08}s`, '--f': `${5 + (h % 4)}s` }}>
            <p>{a.text}</p>
            <span>— {a.name}</span>
          </div>
        );
      })}
    </div>
  );
}

function Cloud({ list }) {
  const ws = useMemo(() => words(list.map(a => a.text)), [list]);
  if (!ws.length) return <p className="ans-empty">낱말이 아직 모자라요. 답이 더 모이면 구름이 커져요.</p>;
  const max = ws[0][1];
  // 큰 낱말이 가운데 오도록 섞어 늘어놓는다
  const order = [];
  ws.forEach((w, i) => (i % 2 ? order.push(w) : order.unshift(w)));
  return (
    <div className="ans-cloud">
      {order.map(([w, n], i) => {
        const h = hash(w);
        const size = 22 + Math.round((n / max) * 70);
        return (
          <span key={w} style={{ fontSize: size, color: COLORS[h % COLORS.length], '--d': `${(i % 20) * 0.06}s`, '--f': `${4 + (h % 5)}s` }} title={`${n}명`}>{w}</span>
        );
      })}
    </div>
  );
}

function One({ list }) {
  const [i, setI] = useState(list.length - 1);
  const [typed, setTyped] = useState('');
  const a = list[Math.min(i, list.length - 1)];
  useEffect(() => {
    let k = 0; setTyped('');
    const t = setInterval(() => { k++; setTyped(a.text.slice(0, k)); if (k >= a.text.length) clearInterval(t); }, 70);
    return () => clearInterval(t);
  }, [a.id, a.text]);
  useEffect(() => {
    const t = setTimeout(() => setI(x => (x + 1) % list.length), Math.max(6000, a.text.length * 70 + 3500));
    return () => clearTimeout(t);
  }, [i, list.length, a.text.length]);
  return (
    <div className="ans-one">
      <div className="ans-one-card" key={a.id} style={{ '--c': COLORS[hash(a.id) % COLORS.length] }}>
        <p>{typed}<b className="caret">|</b></p>
        <span>— {a.name}</span>
      </div>
      <div className="ans-one-tools">
        <button onClick={() => setI(x => (x - 1 + list.length) % list.length)}>◀</button>
        <span>{(i % list.length) + 1} / {list.length}</span>
        <button onClick={() => setI(x => (x + 1) % list.length)}>▶</button>
      </div>
    </div>
  );
}
