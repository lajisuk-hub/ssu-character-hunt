'use client';
import { useState } from 'react';
import { MISSION_GROUPS, PRACTICE, passMinutes } from '../lib/content';

// 필수 4가지를 챕터 4개로 나눠, 챕터마다 하나씩 골라 「나만의 로드맵」을 만든다(원장님 2026-12-09)
export const CHAPTERS = [
  { id: 'think', no: 1, icon: '💭', name: '생각 나누기', desc: '영상 보기 · 질문에 답하기 · 짝 토론 · 여럿이 토론방 중에서 하나를 골라요.', groups: ['video', 'question', 'pair', 'room'] },
  { id: 'campus', no: 2, icon: '🏫', name: '숭실대 찾기', desc: '캐릭터가 숨은 4곳 중 1곳만 가면 돼요. 건물 안까지 안 가도 근처에만 가면 열려요.', groups: ['campus'] },
  { id: 'gallery', no: 3, icon: '📸', name: '사진 전시회', desc: '캠퍼스에서 마음에 드는 공간을 찍고 제목을 붙여요. 사진 전시회에 바로 걸려요.', groups: ['gallery'] },
  { id: 'pledge', no: 4, icon: '✈️', name: '1년 뒤 나의 다짐', desc: '1년 뒤의 나에게 다짐을 적어요. 숭실 하늘을 종이비행기로 날아요.', groups: ['pledge'] },
];
const chapterItems = ch => MISSION_GROUPS.filter(g => ch.groups.includes(g.id)).flatMap(g => g.items.map(it => ({ ...it, group: g.id, groupName: g.name })));
// 사진 전시회는 사진 1장이면 되니 첫 번째만 보여 준다
const choicesOf = ch => (ch.id === 'gallery' ? chapterItems(ch).slice(0, 1) : chapterItems(ch));
const itemLabel = it => (it.group === 'campus' ? `🏫 ${it.title}` : `${it.groupName.split(' ')[0]} ${it.title}${it.kw ? ` · ${it.kw}` : ''}`);

// 고른 것(또는 이미 해 둔 것)을 챕터별로 돌려준다
export function roadmapPicks(me) {
  const done = me.done || {}, rm = me.roadmap || {};
  return Object.fromEntries(CHAPTERS.map(ch => {
    const items = chapterItems(ch);
    const doneIt = items.find(it => done[it.id]);
    const picked = items.find(it => it.id === rm[ch.id]);
    return [ch.id, { item: doneIt || picked || null, ok: !!doneIt }];
  }));
}

export default function Roadmap({ me, onPick, onGo, onBack, onMissions }) {
  const [open, setOpen] = useState(null);
  const picks = roadmapPicks(me);
  const chosen = CHAPTERS.filter(ch => picks[ch.id].item).length;
  const finished = CHAPTERS.filter(ch => picks[ch.id].ok).length;
  const nextCh = CHAPTERS.find(ch => !picks[ch.id].ok);

  if (open) {
    const ch = open;
    const items = choicesOf(ch);
    const groups = MISSION_GROUPS.filter(g => ch.groups.includes(g.id));
    return (
      <section className="roadmap">
        <button className="plain left" onClick={() => setOpen(null)}>← 챕터 4개로 돌아가기</button>
        <p className="eyebrow">챕터 {ch.no}</p>
        <h2>{ch.icon} {ch.name}</h2>
        <p className="muted">{ch.desc}</p>
        <p className="notice-box">👇 이 중에서 <b>하나만</b> 골라 주세요. 나중에 바꿀 수 있어요.</p>
        {groups.map(g => {
          const list = items.filter(it => it.group === g.id);
          if (!list.length) return null;
          return (
            <div key={g.id} className="rm-group">
              {groups.length > 1 && <h3>{g.name}</h3>}
              {list.map(it => {
                const on = picks[ch.id].item?.id === it.id;
                return (
                  <button key={it.id} className={`rm-choice ${on ? 'on' : ''}`} onClick={() => { onPick(ch.id, it.id); setOpen(null); }}>
                    <b>{on ? '✔ ' : ''}{it.title}{it.kw ? ` · ${it.kw}` : ''}</b>
                    <small>{it.q}</small>
                  </button>
                );
              })}
            </div>
          );
        })}
      </section>
    );
  }

  return (
    <section className="roadmap">
      <h2>🧭 나만의 로드맵</h2>
      {chosen < CHAPTERS.length ? (
        <p className="muted">꼭 해야 할 미션을 <b>챕터 4개</b>로 나눴어요. 챕터 버튼을 눌러 <b>하나씩</b> 골라 주세요. 4개를 다 고르면 나만의 길이 만들어져요. ({chosen}/4 고름)</p>
      ) : (
        <p className="muted">4개를 다 골랐어요! 아래 순서대로 하나씩 하면 돼요. 챕터 버튼을 누르면 다시 고를 수 있어요.</p>
      )}

      <div className="rm-grid">
        {CHAPTERS.map(ch => {
          const p = picks[ch.id];
          return (
            <button key={ch.id} className={`rm-chapter ${p.ok ? 'ok' : p.item ? 'picked' : ''}`} onClick={() => !p.ok && setOpen(ch)} disabled={p.ok}>
              <span className="rm-no">챕터 {ch.no}</span>
              <span className="rm-icon">{p.ok ? '✅' : ch.icon}</span>
              <b>{ch.name}</b>
              <small>{p.ok ? `완료 · ${p.item.title}` : p.item ? `고름 · ${p.item.title}` : '눌러서 고르기 ›'}</small>
            </button>
          );
        })}
      </div>

      {chosen === CHAPTERS.length && (
        <>
          <h3 className="rm-title">🗺️ {me.name} 님의 길</h3>
          <ol className="rm-path">
            {CHAPTERS.map(ch => {
              const p = picks[ch.id];
              const isNext = nextCh?.id === ch.id;
              return (
                <li key={ch.id} className={p.ok ? 'ok' : isNext ? 'next' : ''}>
                  <span className="rm-dot">{p.ok ? '✔' : ch.no}</span>
                  <div>
                    <small>챕터 {ch.no} · {ch.name}</small>
                    <b>{itemLabel(p.item)}</b>
                    {p.ok ? <em>완료했어요</em>
                      : <button className={isNext ? 'go now' : 'go'} onClick={() => onGo(p.item)}>{p.item.group === 'campus' ? '🗺️ 지도에서 찾기' : '하러 가기 ›'}</button>}
                  </div>
                </li>
              );
            })}
            <li className={finished === 4 ? 'next' : ''}>
              <span className="rm-dot">🏁</span>
              <div>
                <small>마지막</small>
                <b>{PRACTICE.endClock}까지 {PRACTICE.returnGuide}로 돌아와 QR 찍기</b>
                <em>실습 {passMinutes()}분 이상 + 챕터 4개 + QR이면 패스 증명서가 나와요</em>
                {finished === 4 && <button className="go now" onClick={onBack}>🏫 돌아왔어요 (QR)</button>}
              </div>
            </li>
          </ol>
          <p className="small">시간이 남으면 「🎯 미션」에서 다른 미션도 자유롭게 해 보세요.</p>
          <button className="btn-line" onClick={onMissions}>🎯 다른 미션 더 보기</button>
        </>
      )}
    </section>
  );
}

