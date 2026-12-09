'use client';
import { useState } from 'react';
import { MISSION_GROUPS, PRACTICE, passMinutes } from '../lib/content';
import { elapsedMin } from '../lib/store';

// 필수 4가지를 챕터 4개로 나눠 한 단계씩 안내하며 「나만의 로드맵」을 만든다(원장님 2026-12-09)
// 챕터1은 방법(영상·질문·짝 토론·토론방)부터 고르고, 방법·항목 모두 여러 개 고를 수 있다.
export const CHAPTERS = [
  { id: 'think', no: 1, icon: '💭', name: '생각 나누기', groups: ['video', 'question', 'pair', 'room'] },
  { id: 'campus', no: 2, icon: '🏫', name: '숭실대 찾기', groups: ['campus'] },
  { id: 'gallery', no: 3, icon: '📸', name: '사진 전시회', groups: ['gallery'] },
  { id: 'pledge', no: 4, icon: '✈️', name: '1년 뒤 나의 다짐', groups: ['pledge'] },
];
const WAYS = [
  { id: 'video', icon: '🎬', name: '영상 보고 의견 남기기', desc: '짧은 영상(3개 중 골라)을 보고 내 생각을 적어요.' },
  { id: 'question', icon: '❓', name: '질문에 대한 생각 남기기', desc: '질문 8개 중 마음에 닿는 질문에 내 생각을 적어요.' },
  { id: 'pair', icon: '🎙', name: '짝과 토론하기', desc: '동료 한 명과 이야기 나누며 녹음하고 정리본을 올려요.' },
  { id: 'room', icon: '👥', name: '여럿이 토론방', desc: '질문마다 있는 방에 들어가 여러 명이 글·녹음으로 이야기해요.' },
];
const groupItems = gid => { const g = MISSION_GROUPS.find(x => x.id === gid); return g ? g.items.map(it => ({ ...it, group: g.id, groupName: g.name })) : []; };
const chapterItems = ch => ch.groups.flatMap(groupItems);
const ALL = CHAPTERS.flatMap(chapterItems);
const byId = id => ALL.find(it => it.id === id);
const asList = v => (Array.isArray(v) ? v : v ? [v] : []);
const itemLabel = it => (it.group === 'campus' ? `🏫 ${it.title}` : `${it.groupName.split(' ')[0]} ${it.title}${it.kw ? ` · ${it.kw}` : ''}`);
const MUST_PLACE = 'bestshot';   // 사진 찍는 곳은 필수(원장님 12-09)
export const roadmapCampus = me => asList(me?.roadmap?.campus)[0] || null;

// 저장된 로드맵(+이미 한 미션)을 챕터별 목록으로
function picksOf(me) {
  const done = me.done || {}, rm = me.roadmap || {};
  return Object.fromEntries(CHAPTERS.map(ch => {
    const ids = new Set(asList(rm[ch.id]));
    chapterItems(ch).forEach(it => { if (done[it.id]) ids.add(it.id); });
    return [ch.id, [...ids].filter(byId)];
  }));
}

export default function Roadmap({ me, onSave, onGo, onBack, onMissions }) {
  const saved = me.roadmap || {};
  const [step, setStep] = useState(saved.confirmed ? 'path' : 0);   // 0~3 챕터, 'confirm', 'path'
  const [draft, setDraft] = useState(() => { const p = picksOf(me); if (!p.campus.includes(MUST_PLACE)) p.campus = [MUST_PLACE, ...p.campus]; return p; });
  const init = picksOf(me).think.map(id => byId(id).group);
  const [ways, setWays] = useState(() => [...new Set(init)]);
  const [qSolo, setQSolo] = useState(() => init.includes('question'));   // 질문: 혼자 답하기를 골랐는지
  const done = me.done || {};

  const toggle = (ch, id) => (ch === 'campus' && id === MUST_PLACE) ? null : setDraft(d => ({ ...d, [ch]: d[ch].includes(id) ? (done[id] ? d[ch] : d[ch].filter(x => x !== id)) : [...d[ch], id] }));
  const toggleWay = w => {
    setWays(ws => ws.includes(w) ? ws.filter(x => x !== w) : [...ws, w]);
    // 방법을 빼면 그 방법의 항목도 뺀다(이미 한 것은 남김)
    if (ways.includes(w)) setDraft(d => ({ ...d, think: d.think.filter(id => byId(id).group !== w || done[id]) }));
  };
  const steps = (
    <div className="rm-steps">
      {CHAPTERS.map((ch, i) => <span key={ch.id} className={step === i ? 'on' : (typeof step === 'number' ? i < step : true) ? 'past' : ''}>{ch.icon} {ch.no}</span>)}
      <span className={step === 'confirm' ? 'on' : step === 'path' ? 'past' : ''}>✔ 확인</span>
    </div>
  );
  const nextBtn = (ok, label = '다음 챕터로 가기 ›') => (
    <div className="rm-nav">
      {step > 0 && <button className="btn-line" onClick={() => { setStep(step - 1); window.scrollTo(0, 0); }}>‹ 이전</button>}
      <button className="big" disabled={!ok} onClick={() => { setStep(step === 3 ? 'confirm' : step + 1); window.scrollTo(0, 0); }}>{label}</button>
    </div>
  );
  const pickList = (ch, items) => (
    <div className="rm-group">
      {items.map(it => {
        const on = draft[ch].includes(it.id);
        return (
          <button key={it.id} className={`rm-choice ${on ? 'on' : ''}`} onClick={() => toggle(ch, it.id)}>
            <b><span className="rm-check">{on ? '☑' : '☐'}</span> {it.title}{ch === 'campus' && it.id === MUST_PLACE ? ' ⭐ 필수' : ''}{it.kw ? ` · ${it.kw}` : ''}{done[it.id] ? ' (이미 했어요)' : ''}</b>
            <small>{it.q}</small>
          </button>
        );
      })}
    </div>
  );

  // ── 챕터 1: 생각 나누기 ──
  if (step === 0) {
    return (
      <section className="roadmap">
        <h2>🧭 나만의 로드맵 만들기</h2>
        {steps}
        <p className="eyebrow">챕터 1</p>
        <h2>💭 생각 나누기</h2>
        <p className="muted">오늘 어떤 방법으로 생각을 나눠 볼까요? <b>여러 개 골라도 돼요.</b> (1개만 해도 필수 완료예요)</p>
        <p className="notice-box">① 먼저 <b>방법</b>을 눌러 고르세요.</p>
        <div className="rm-ways">
          {WAYS.map(w => (
            <button key={w.id} className={`rm-way ${ways.includes(w.id) ? 'on' : ''}`} onClick={() => toggleWay(w.id)}>
              <span className="rm-icon">{w.icon}</span><b>{w.name}</b><small>{w.desc}</small>
              {ways.includes(w.id) && <em>✔ 골랐어요</em>}
            </button>
          ))}
        </div>
        {ways.length > 0 && <p className="notice-box">② 이제 무엇을 할지 고르세요. <b>여러 개 골라도 돼요.</b></p>}
        {WAYS.filter(w => ways.includes(w.id)).map(w => (
          <div key={w.id} className="rm-sub">
            <h3>{w.icon} {w.name}</h3>
            {w.id === 'question' && (
              <div className="q-how">
                <p><b>어떻게 생각을 나눌까요?</b> (여러 개 골라도 돼요)</p>
                <button className={`rm-choice ${qSolo ? 'on' : ''}`} onClick={() => setQSolo(v => !v)}>
                  <b><span className="rm-check">{qSolo ? '☑' : '☐'}</span> 🙋 혼자 질문에 답하기</b>
                  <small>질문을 골라 내 생각을 <b>100자 이상</b> 남겨요. 「🎤 말로 하기」로 말하면 글자로 적혀요.</small>
                </button>
                <button className={`rm-choice ${ways.includes('pair') ? 'on' : ''}`} onClick={() => toggleWay('pair')}>
                  <b><span className="rm-check">{ways.includes('pair') ? '☑' : '☐'}</span> 🎙 지인과 이야기하며 음성 녹음</b>
                  <small>동료 한 명과 질문으로 이야기 나누고 녹음해요. (아래 「짝과 토론하기」에서 골라요)</small>
                </button>
                <button className={`rm-choice ${ways.includes('room') ? 'on' : ''}`} onClick={() => toggleWay('room')}>
                  <b><span className="rm-check">{ways.includes('room') ? '☑' : '☐'}</span> 👥 토론방에서 여럿이 토론</b>
                  <small>질문마다 있는 토론방에 들어가 여러 명과 이야기해요. (아래 「여럿이 토론방」에서 골라요)</small>
                </button>
              </div>
            )}
            {(w.id !== 'question' || qSolo) && pickList('think', groupItems(w.id))}
          </div>
        ))}
        {nextBtn(draft.think.length > 0)}
        {!draft.think.length && <p className="small center-text">하나 이상 고르면 다음 챕터로 갈 수 있어요.</p>}
      </section>
    );
  }

  // ── 챕터 2: 숭실대 찾기 ──
  if (step === 1) {
    return (
      <section className="roadmap">
        {steps}
        <p className="eyebrow">챕터 2</p>
        <h2>🏫 숭실대 찾기</h2>
        <div className="rm-explain">
          <p>캠퍼스 곳곳 <b>4곳</b>에 우리아이들 캐릭터가 숨어 있어요. 그곳에 가면 지도에서 <b>「📷 캐릭터 찾기」</b> 단추가 나타나고, 캐릭터를 찾으면 그 장소의 미션(글쓰기·사진)을 해요.</p>
          <p>📍 건물 안까지 안 들어가도 <b>근처에만 가면</b> 열려요. 위치가 안 잡히면 「위치가 안 잡혀요」 → 그곳 상징물 사진으로 인증해요.</p>
          <p>⭐ 사진 찍는 곳 <b>「최고의 한 컷」은 필수</b>예요(이미 골라 두었어요). 다른 곳도 가고 싶으면 더 골라도 돼요.</p>
          <p>🙋 캐릭터가 나타나면 <b>「저를 눌러요!」</b> 말풍선이 떠요. 캐릭터를 누르면 찾기 완료!</p>
        </div>
        <p className="notice-box">👇 갈 곳을 눌러 고르세요.</p>
        {pickList('campus', groupItems('campus'))}
        {nextBtn(true)}
      </section>
    );
  }

  // ── 챕터 3: 사진 전시회 ──
  if (step === 2) {
    const g1 = groupItems('gallery')[0];
    const on = draft.gallery.length > 0;
    return (
      <section className="roadmap">
        {steps}
        <p className="eyebrow">챕터 3</p>
        <h2>📸 우리들의 사진 전시회</h2>
        <div className="rm-explain">
          <p className="photo-emph">📸 오늘을 기념할 사진을 찍어 주세요!</p>
          <p>찍은 사진에 <b>제목</b>을 붙여요. 함께한 동기·선생님, 웃음이 터진 순간, 마음에 남은 공간 무엇이든 좋아요.</p>
          <p>찍은 사진은 <b>사진 전시회에 전시됩니다.</b> 금빛 액자로 바로 걸리고, 마무리 시간에 다 함께 봐요.</p>
          <p>✅ <b>사진 1장</b>이면 필수 완료예요. (더 찍고 싶으면 「🎯 미션」에서 3장까지)</p>
        </div>
        <button className={`rm-choice big-choice ${on ? 'on' : ''}`} onClick={() => setDraft(d => ({ ...d, gallery: on && !draft.gallery.some(id => done[id]) ? [] : [g1.id] }))}>
          <b><span className="rm-check">{on ? '☑' : '☐'}</span> 오늘을 기념할 사진 1장 찍어 전시할게요</b>
        </button>
        {nextBtn(on)}
      </section>
    );
  }

  // ── 챕터 4: 1년 뒤 나의 다짐 ──
  if (step === 3) {
    const d1 = groupItems('pledge')[0];
    const on = draft.pledge.length > 0;
    return (
      <section className="roadmap">
        {steps}
        <p className="eyebrow">챕터 4</p>
        <h2>✈️ 1년 뒤 나의 다짐</h2>
        <div className="rm-explain">
          <p><b>1년 뒤의 나</b>는 어떤 모습이면 좋을까요? 나에게 보내는 다짐을 짧게 적고, 원하면 손그림도 그려요.</p>
          <p>「다짐 날리기」를 누르면 다짐이 <b>종이비행기</b>가 되어 숭실 캠퍼스 하늘을 날아다니고, 마무리 시간에 함께 봐요.</p>
          <p>✅ 실습이 끝나기 전, <b>마지막에</b> 남기면 좋아요.</p>
        </div>
        <button className={`rm-choice big-choice ${on ? 'on' : ''}`} onClick={() => setDraft(d => ({ ...d, pledge: on && !done[d1.id] ? [] : [d1.id] }))}>
          <b><span className="rm-check">{on ? '☑' : '☐'}</span> 마지막에 다짐을 남길게요</b>
        </button>
        {nextBtn(on, '다 골랐어요 ›')}
      </section>
    );
  }

  // ── 확인 ──
  if (step === 'confirm') {
    return (
      <section className="roadmap">
        {steps}
        <h2>🤔 이게 맞습니까?</h2>
        <p className="muted">{me.name} 님이 고른 오늘의 일정이에요. 맞으면 「네, 맞아요」를 눌러 주세요.</p>
        <ol className="rm-confirm">
          {CHAPTERS.map(ch => (
            <li key={ch.id}>
              <small>챕터 {ch.no} · {ch.icon} {ch.name}</small>
              {draft[ch.id].map(id => <b key={id}>{itemLabel(byId(id))}</b>)}
            </li>
          ))}
          <li><small>마지막</small><b>🏁 {PRACTICE.endClock}까지 {PRACTICE.returnGuide}로 돌아와 QR 찍기</b></li>
        </ol>
        <div className="rm-nav">
          <button className="btn-line" onClick={() => { setStep(0); window.scrollTo(0, 0); }}>‹ 다시 고를래요</button>
          <button className="big" onClick={() => { onSave({ ...draft, confirmed: true }); setStep('path'); window.scrollTo(0, 0); }}>네, 맞아요</button>
        </div>
      </section>
    );
  }

  // ── 완성된 길 ──
  const picks = picksOf(me);
  const chOk = ch => picks[ch.id].some(id => done[id]);
  const nextCh = CHAPTERS.find(ch => !chOk(ch));
  const allOk = !nextCh;
  return (
    <section className="roadmap">
      {roadmapAllDone(me) ? <FinishGuide me={me} onBack={onBack} /> : <div className="rm-start">
        <b>🚩 일정대로 시작하세요!</b>
        <span>위에서부터 차례로 「하러 가기」를 누르면 돼요. 챕터마다 1개만 끝내도 필수 완료예요.</span>
      </div>}
      <h3 className="rm-title">🗺️ {me.name} 님의 로드맵</h3>
      <ol className="rm-path">
        {CHAPTERS.map(ch => {
          const ok = chOk(ch), isNext = nextCh?.id === ch.id;
          return (
            <li key={ch.id} className={ok ? 'ok' : isNext ? 'next' : ''}>
              <span className="rm-dot">{ok ? '✔' : ch.no}</span>
              <div>
                <small>챕터 {ch.no} · {ch.name}{ok ? ' · 필수 완료 ✓' : ''}</small>
                {picks[ch.id].map(id => {
                  const it = byId(id);
                  return (
                    <div key={id} className={`rm-item ${done[id] ? 'did' : ''}`}>
                      <b>{done[id] ? '✅ ' : ''}{itemLabel(it)}</b>
                      {!done[id] && <button className={isNext ? 'go now' : 'go'} onClick={() => onGo(it)}>{it.group === 'campus' ? '🗺️ 지도에서 찾기' : '하러 가기 ›'}</button>}
                    </div>
                  );
                })}
              </div>
            </li>
          );
        })}
        <li className={allOk ? 'next' : ''}>
          <span className="rm-dot">🏁</span>
          <div>
            <small>마지막</small>
            <b>{PRACTICE.endClock}까지 {PRACTICE.returnGuide}로 돌아와 QR 찍기</b>
            <em>실습 {passMinutes()}분 이상 채우고 QR을 찍으면 패스 증명서가 나와요(미션을 다 못 해도 괜찮아요)</em>
            {allOk && <button className="go now" onClick={onBack}>🏫 돌아왔어요 (QR)</button>}
          </div>
        </li>
      </ol>
      <button className="btn-line" onClick={() => { setDraft(picksOf(me)); setWays([...new Set(picksOf(me).think.map(id => byId(id).group))]); setStep(0); window.scrollTo(0, 0); }}>✏️ 로드맵 다시 만들기</button>
      <button className="btn-line" onClick={onMissions}>🎯 다른 미션 더 보기</button>
    </section>
  );
}

// 미션을 하나 끝낸 뒤 「다음 일정」을 바로 보여 준다
export function NextSteps({ me, onGo, onRoadmap, onBack }) {
  const done = me.done || {};
  if (roadmapAllDone(me)) return <FinishGuide me={me} onBack={onBack} />;
  if (!me.roadmap?.confirmed) {
    return (
      <div className="next-steps">
        <b>🧭 다음엔 무엇을 할까요?</b>
        <p className="small">「나만의 로드맵」을 만들면 다음 일정을 차례로 안내해 드려요.</p>
        <button className="big" onClick={onRoadmap}>🧭 나만의 로드맵 만들기</button>
      </div>
    );
  }
  const picks = picksOf(me);
  const chOk = ch => picks[ch.id].some(id => done[id]);
  // 아직 필수가 안 끝난 챕터의 항목 먼저, 그다음 나머지 고른 항목
  const order = [...CHAPTERS.filter(ch => !chOk(ch)), ...CHAPTERS.filter(chOk)];
  const todo = order.flatMap(ch => picks[ch.id].filter(id => !done[id]).map(id => ({ ch, it: byId(id), must: !chOk(ch) })));
  const left = CHAPTERS.filter(ch => !chOk(ch));
  return (
    <div className="next-steps">
      <b>🧭 {me.name} 님의 다음 일정</b>
      {left.length ? <p className="small">필수 챕터 {4 - left.length}/4 완료 · 남은 챕터: {left.map(ch => `${ch.icon} ${ch.name}`).join(', ')}</p>
        : <p className="small">🎉 필수 챕터 4개를 모두 끝냈어요! {PRACTICE.endClock}까지 {PRACTICE.returnGuide}로 돌아와 QR을 찍어 주세요.</p>}
      <ol>
        {todo.slice(0, 3).map(({ ch, it, must }, i) => (
          <li key={it.id} className={i === 0 ? 'now' : ''}>
            <div><small>챕터 {ch.no} · {ch.name}{must ? ' · 필수' : ''}</small><b>{itemLabel(it)}</b></div>
            <button onClick={() => onGo(it)}>{i === 0 ? '바로 가기 ›' : '가기'}</button>
          </li>
        ))}
      </ol>
      {!todo.length && left.length > 0 && <p className="small">남은 챕터에서 할 것을 로드맵에서 골라 주세요.</p>}
      <button className="btn-line" onClick={onRoadmap}>🧭 내 로드맵 전체 보기</button>
    </div>
  );
}

// 내가 정한 미션(로드맵)을 모두 마쳤는지
export function roadmapAllDone(me) {
  if (!me?.roadmap?.confirmed) return false;
  const done = me.done || {}, picks = picksOf(me);
  return CHAPTERS.every(ch => picks[ch.id].length && picks[ch.id].every(id => done[id]));
}

// 다 마쳤을 때: 끝났다는 안내 + 마지막 일정·장소 + 교실 QR 인증
export function FinishGuide({ me, onBack }) {
  const mins = elapsedMin(me, Date.now()), goal = passMinutes();
  return (
    <div className="finish-guide">
      <div className="fg-head">🎉</div>
      <h2>{me.name} 님이 정한 미션을 모두 마쳤어요!</h2>
      <p className="muted">수고하셨어요. 이제 마지막 일정만 남았어요.</p>
      <ol>
        <li><b>🕔 마지막 일정</b><span><b>{PRACTICE.endClock}까지</b> 교실로 돌아와 마무리 정리 시간에 함께해요.</span></li>
        <li><b>📍 장소</b><span><b>{PRACTICE.room}</b></span></li>
        <li><b>📷 도착하면</b><span>교실에 붙은 <b>QR을 휴대폰 카메라로 찍어 인증</b>하세요. 안 되면 아래 단추를 눌러 QR 아래 적힌 코드를 넣어요.</span></li>
      </ol>
      {mins < goal && <p className="warn">⏱ 실습 인정은 {goal}분부터예요. 지금 {mins}분 — {goal - mins}분 더 채운 뒤에 QR을 찍어 주세요. 시간이 남으면 다른 미션을 더 해 보세요.</p>}
      <button className="big" onClick={onBack}>🏫 교실에 도착했어요 (QR 인증)</button>
    </div>
  );
}
