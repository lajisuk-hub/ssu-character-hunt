'use client';
import { useEffect, useState } from 'react';
import { PLACES, TALKS, FREE_ACTS, PRACTICE, MISSION_GROUPS, ALL_MISSIONS } from '../lib/content';

const hm = t => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export function actName(act, note) {
  const [k, id] = String(act).split(':');
  if (k === 'place') { const p = PLACES.find(x => x.id === id); return p ? `🎯 ${p.name} (캐릭터·미션)` : act; }
  if (k === 'mission') { const m = ALL_MISSIONS.find(x => x.id === id); return m ? `${m.groupName.split(' ')[0]} ${m.title}` : act; }
  if (k === 'talk') { const t = TALKS.find(x => x.id === id); return t ? `💬 ${t.name}` : act; }
  const f = FREE_ACTS.find(x => x.id === act);
  return f ? (act === 'free' && note ? `✏️ ${note}` : f.name) : act;
}

// 2시간 계획: 시작 시각부터 10분 단위로 시각을 고르고 할 일을 넣는다
export default function Plan({ me, onSave }) {
  const [items, setItems] = useState(me.plan || []);
  const [saved, setSaved] = useState(true);
  useEffect(() => { if (saved) setItems(me.plan || []); }, [me.plan, saved]);

  const start = me.startedAt || Date.now();
  const base = Math.ceil(start / 600000) * 600000;
  const slots = Array.from({ length: PRACTICE.minutes / 10 + 1 }, (_, i) => base + i * 600000).filter(t => t <= start + PRACTICE.minutes * 60000);
  const done = me.done || {};
  const talked = new Set(Object.values(me.logs || {}).map(l => l.room).filter(Boolean));

  const change = fn => { setItems(prev => fn(prev)); setSaved(false); };
  const add = () => change(prev => {
    const last = prev.length ? Math.max(...prev.map(x => x.t)) + 1200000 : slots[0];
    const t = slots.find(s => s >= last) ?? slots[slots.length - 1];
    return [...prev, { id: newId(), t, act: '', note: '' }];
  });
  const sorted = [...items].sort((a, b) => a.t - b.t);
  const isDone = it => {
    const [k, id] = it.act.split(':');
    if (k === 'place' || k === 'mission') return !!done[id];
    if (k === 'talk') return talked.has(id);
    return false;
  };

  return (
    <section className="plan">
      <h2>📝 나의 2시간 계획</h2>
      <p className="muted">지도를 보고 갈 곳과 시간을 정해 주세요. 식사·차 마시기도 넣어도 돼요. 계획은 언제든 고칠 수 있어요.</p>
      <p className="small">시작 {hm(start)} → 끝 {hm(start + PRACTICE.minutes * 60000)}</p>

      <ul className="plan-list">
        {sorted.map(it => (
          <li key={it.id} className={isDone(it) ? 'done' : ''}>
            <select value={it.t} onChange={e => change(p => p.map(x => (x.id === it.id ? { ...x, t: +e.target.value } : x)))} aria-label="시각">
              {slots.map(s => <option key={s} value={s}>{hm(s)}</option>)}
            </select>
            <select value={it.act} onChange={e => change(p => p.map(x => (x.id === it.id ? { ...x, act: e.target.value } : x)))} aria-label="할 일">
              <option value="">할 일 고르기</option>
              {MISSION_GROUPS.map(g => (
                <optgroup key={g.id} label={g.name}>
                  {g.items.map(it => <option key={it.id} value={g.id === 'campus' ? `place:${it.id}` : `mission:${it.id}`}>{g.name.split(' ')[0]} {it.title}</option>)}
                </optgroup>
              ))}
              <optgroup label="토론 쉼터">{TALKS.map(t => <option key={t.id} value={`talk:${t.id}`}>💬 {t.name}</option>)}</optgroup>
              <optgroup label="자유 활동">{FREE_ACTS.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</optgroup>
            </select>
            {it.act === 'free' && <input value={it.note} maxLength={40} placeholder="무엇을 할지 적기" onChange={e => change(p => p.map(x => (x.id === it.id ? { ...x, note: e.target.value } : x)))} />}
            <button className="del" aria-label="빼기" onClick={() => change(p => p.filter(x => x.id !== it.id))}>✕</button>
            {isDone(it) && <span className="tick">✓ 완료</span>}
          </li>
        ))}
      </ul>
      <button className="btn-line" onClick={add}>＋ 할 일 더하기</button>
      <button className="big" disabled={saved || !items.some(x => x.act)} onClick={() => { onSave(items.filter(x => x.act)); setSaved(true); }}>
        {saved ? (items.length ? '저장됨 ✓' : '할 일을 더해 주세요') : '계획 저장하기'}
      </button>
    </section>
  );
}
