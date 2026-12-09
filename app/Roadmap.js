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
  { id: 'question', icon: '❓', name: '질문에 대한 생각 남기기', desc: '질문 7개 중 마음에 닿는 질문에 내 생각을 적어요.' },
  { id: 'pair', icon: '🎙', name: '짝과 토론하기', desc: '동료 한 명과 이야기 나누며 녹음하고 정리본을 올려요.' },
  { id: 'room', icon: '👥', name: '여럿이 토론방', desc: '가상의 토론방이에요. 채팅으로 토론해요.' },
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
  const [step, setStep] = useState(saved.confirmed ? 'path' : 'home');   // home(3가지 고르기) · 0 생각 나누기 · 1 숭실대 찾기(+사진) · 3 다짐 · confirm · path
  const [draft, setDraft] = useState(() => { const p = picksOf(me); if (!p.campus.includes(MUST_PLACE)) p.campus = [MUST_PLACE, ...p.campus]; if (!p.gallery.length) p.gallery = [groupItems('gallery')[0].id]; if (!p.pledge.length) p.pledge = [groupItems('pledge')[0].id]; return p; });   // 다짐도 필수(12-09)
  const init = picksOf(me).think.map(id => byId(id).group);
  const [ways, setWays] = useState(() => [...new Set(init)]);
  const [qOn, setQOn] = useState(() => init.some(g => ['question', 'pair', 'room'].includes(g)));   // 「질문으로 생각 나누기」를 골랐는지
  const done = me.done || {};

  const toggle = (ch, id) => (ch === 'campus' && id === MUST_PLACE) ? null : setDraft(d => ({ ...d, [ch]: d[ch].includes(id) ? (done[id] ? d[ch] : d[ch].filter(x => x !== id)) : [...d[ch], id] }));
  const toggleWay = w => {
    setWays(ws => ws.includes(w) ? ws.filter(x => x !== w) : [...ws, w]);
    // 방법을 빼면 그 방법의 항목도 뺀다(이미 한 것은 남김)
    if (ways.includes(w)) setDraft(d => ({ ...d, think: d.think.filter(id => byId(id).group !== w || done[id]) }));
  };
  const [seen, setSeen] = useState(() => new Set());   // 들어가 본 단계(처음 화면에 ✔ 표시)
  const go = st => { if (typeof step === 'number') setSeen(v => new Set(v).add(step)); setStep(st); window.scrollTo(0, 0); };
  const STEP_NO = { 0: 1, 1: 2, 3: 3 };
  const steps = (
    <div className="rm-steps">
      {[[0, '💭 1'], [1, '🏫 2'], [3, '✈️ 3']].map(([st, label]) => (
        <span key={st} className={step === st ? 'on' : (typeof step === 'number' && STEP_NO[st] < STEP_NO[step]) || step === 'confirm' || step === 'path' ? 'past' : ''}>{label}</span>
      ))}
      <span className={step === 'confirm' ? 'on' : step === 'path' ? 'past' : ''}>✔ 확인</span>
    </div>
  );
  const NEXT = { 0: 1, 1: 3, 3: 'confirm' }, PREV = { 0: 'home', 1: 0, 3: 1 };
  // 고르고 나면 「오늘 할 것」 화면으로 돌아간다(원장님 12-09). 바로 다음 단계로 가는 작은 단추도 남긴다.
  const nextBtn = (ok, label = '다음 단계 ›') => (
    <>
      <button className="big" disabled={!ok} onClick={() => go('home')}>✔ 골랐어요 · 오늘 할 것으로 돌아가기</button>
      {ok && NEXT[step] !== 'confirm' && <button className="btn-sub" onClick={() => go(NEXT[step])}>{label.replace('다음:', '바로 다음:')}</button>}
    </>
  );
  const homeTop = <button className="rm-hometop" onClick={() => go('home')}>‹ 📋 오늘 할 것으로</button>;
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

  // ── 처음: 오늘 할 것 3가지 ──
  if (step === 'home') {
    const thinkOk = draft.think.length > 0;
    const BIG = [
      { st: 0, no: 1, icon: '💭', name: '영상 및 질문을 통한 생각 나누기', desc: '영상을 보거나, 질문으로 혼자·짝·토론방에서 생각을 나눠요.', ok: thinkOk },
      { st: 1, no: 2, icon: '🏫', name: '숭실대 찾기', desc: '캠퍼스에 숨은 캐릭터 찾기 + 오늘을 기념할 사진 찍기', ok: true, sub: '「최고의 한 컷」은 꼭' },
      { st: 3, no: 3, icon: '✈️', name: '1년 뒤 나의 다짐', desc: '마지막에 다짐을 남기면 종이비행기로 날아가요.', ok: true, sub: '다짐은 꼭(필수)' },
    ];
    return (
      <section className="roadmap">
        <h2>🧭 오늘 할 것을 선택하세요</h2>
        <p className="notice-box">👇 각 버튼을 눌러 오늘 할 것을 선택하세요. <b>1번부터 차례로 누르거나, 하고 싶은 것부터 하셔도 됩니다.</b> 고르고 나면 이 화면으로 다시 돌아와요.</p>
        <div className="rm-home">
          {BIG.map(x => (
            <button key={x.no} className={`rm-home-btn ${seen.has(x.st) && x.ok ? 'on' : ''}`} onClick={() => go(x.st)}>
              <span className="rm-home-no">{x.no}</span>
              <span className="rm-home-txt"><b>{x.icon} {x.name}</b><small>{x.desc}</small>{x.sub && <em>⭐ {x.sub}</em>}</span>
              <span className="rm-home-go">{seen.has(x.st) && x.ok ? '✔' : '›'}</span>
            </button>
          ))}
        </div>
        {thinkOk ? <button className="big" onClick={() => go('confirm')}>다 골랐어요 › 오늘 일정표 만들기</button>
          : <p className="small center-text">1번에서 하나 이상 고르면 오늘 일정표를 만들 수 있어요.</p>}
      </section>
    );
  }

  // ── 1단계: 영상 및 질문을 통한 생각 나누기 ──
  if (step === 0) {
    const pickWay = w => toggleWay(w);
    const toggleQ = () => {
      if (qOn) ['question', 'pair', 'room'].filter(w => ways.includes(w)).forEach(toggleWay);
      setQOn(!qOn);
    };
    const choice = (on, onClick, title, desc) => (
      <button className={`rm-choice ${on ? 'on' : ''}`} onClick={onClick}>
        <b><span className="rm-check">{on ? '☑' : '☐'}</span> {title}</b><small>{desc}</small>
      </button>
    );
    return (
      <section className="roadmap">
        {homeTop}
        {steps}
        <p className="eyebrow">1단계</p>
        <h2>💭 영상 및 질문을 통한 생각 나누기</h2>
        <p className="notice-box">① 무엇으로 생각을 나눌까요? <b>둘 다 골라도 돼요.</b></p>
        <div className="rm-ways">
          <button className={`rm-way ${ways.includes('video') ? 'on' : ''}`} onClick={() => pickWay('video')}>
            <span className="rm-icon">🎬</span><b>영상 보고 의견 남기기</b><small>짧은 영상(3개 중 골라)을 보고 내 생각을 적어요.</small>
            {ways.includes('video') && <em>✔ 골랐어요</em>}
          </button>
          <button className={`rm-way ${qOn ? 'on' : ''}`} onClick={toggleQ}>
            <span className="rm-icon">❓</span><b>질문으로 생각 나누기</b><small>질문을 골라 혼자·짝과·토론방에서 생각을 나눠요.</small>
            {qOn && <em>✔ 골랐어요</em>}
          </button>
        </div>
        {qOn && (
          <div className="q-how">
            <p><b>② 질문으로 어떻게 나눌까요?</b> (여러 개 골라도 돼요)</p>
            {choice(ways.includes('question'), () => pickWay('question'), '🙋 혼자 질문 고르고 답하기', '질문을 골라 100자 이상 답해요. 🎤 말로 하면 글자로 적혀요(음성 가능).')}
            {choice(ways.includes('pair'), () => pickWay('pair'), '🎙 지인과 함께 토론하기', '동료 한 명과 질문 하나로 이야기 나누며 녹음하고, 정리해서 올려요(1번만).')}
            {choice(ways.includes('room'), () => pickWay('room'), '👥 가상 토론방에서 토론해 보기', '가상의 토론방입니다. 채팅으로 토론해요. 「💬 토론」(토론 쉼터)을 누르고 토론방에 입장해 주세요.')}
          </div>
        )}
        {ways.length > 0 && <p className="notice-box">③ 이제 무엇을 할지 고르세요. <b>여러 개 골라도 돼요.</b></p>}
        {WAYS.filter(w => ways.includes(w.id)).map(w => (
          <div key={w.id} className="rm-sub">
            <h3>{w.icon} {w.name}</h3>
            {w.id === 'room' && <p className="room-note">💬 <b>가상의 토론방입니다.</b> 채팅으로 토론합니다. 방 2개 중 마음에 드는 방을 골라요.<br />👉 토론방에 들어갈 때는 아래 <b>「💬 토론」(토론 쉼터)을 누르고 토론방에 입장해 주세요.</b></p>}
            {pickList('think', groupItems(w.id))}
          </div>
        ))}
        {nextBtn(draft.think.length > 0, '다음: 숭실대 찾기 ›')}
        {!draft.think.length && <p className="small center-text">하나 이상 고르면 다음 단계로 갈 수 있어요.</p>}
      </section>
    );
  }

  // ── 챕터 2: 숭실대 찾기 ──
  if (step === 1) {
    return (
      <section className="roadmap">
        {homeTop}
        {steps}
        <p className="eyebrow">2단계</p>
        <h2>🏫 숭실대 찾기</h2>
        <div className="rm-explain">
          <p>캠퍼스 곳곳 <b>4곳</b>에 우리아이들 캐릭터가 숨어 있어요. 그곳에 가면 지도에서 <b>「📷 캐릭터 찾기」</b> 단추가 나타나고, 캐릭터를 찾으면 그 장소의 미션(글쓰기·사진)을 해요.</p>
          <p>📍 건물 안까지 안 들어가도 <b>근처에만 가면</b> 열려요. 위치가 안 잡히면 「위치가 안 잡혀요」 → 그곳 상징물 사진으로 인증해요.</p>
          <p>⭐ 사진 찍는 곳 <b>「최고의 한 컷」은 필수</b>예요(이미 골라 두었어요). 다른 곳도 가고 싶으면 더 골라도 돼요.</p>
          <p>🙋 캐릭터가 나타나면 <b>「저를 눌러요!」</b> 말풍선이 떠요. 캐릭터를 누르면 찾기 완료!</p>
        </div>
        <p className="notice-box">👇 갈 곳을 눌러 고르세요.</p>
        {pickList('campus', groupItems('campus'))}
        <div className="rm-sub">
          <h3>📸 사진 전시회</h3>
          <p className="photo-emph">📸 오늘을 기념할 사진을 찍어 주세요!</p>
          <p className="small">함께한 동기·선생님, 웃음이 터진 순간, 마음에 남은 공간 무엇이든 좋아요. 찍은 사진은 사진 전시회에 전시됩니다.</p>
        </div>
        {nextBtn(true, '다음: 1년 뒤 나의 다짐 ›')}
      </section>
    );
  }

  // ── 챕터 4: 1년 뒤 나의 다짐 ──
  if (step === 3) {
    const d1 = groupItems('pledge')[0];
    const on = draft.pledge.length > 0;
    return (
      <section className="roadmap">
        {homeTop}
        {steps}
        <p className="eyebrow">3단계</p>
        <h2>✈️ 1년 뒤 나의 다짐</h2>
        <div className="rm-explain">
          <p><b>1년 뒤의 나</b>는 어떤 모습이면 좋을까요? 나에게 보내는 다짐을 짧게 적고, 원하면 손그림도 그려요.</p>
          <p>「다짐 날리기」를 누르면 다짐이 <b>종이비행기</b>가 되어 숭실 캠퍼스 하늘을 날아다니고, 마무리 시간에 함께 봐요.</p>
          <p>✅ 실습이 끝나기 전, <b>마지막에</b> 남기면 좋아요.</p>
        </div>
        <button className={`rm-choice big-choice ${on ? 'on' : ''}`} onClick={() => {}}>
          <b><span className="rm-check">☑</span> 마지막에 다짐을 남길게요 ⭐ 필수</b>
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
              <small>{ch.icon} {ch.name}</small>
              {draft[ch.id].map(id => <b key={id}>{itemLabel(byId(id))}</b>)}
            </li>
          ))}
          <li><small>마지막</small><b>🏁 {PRACTICE.endClock}까지 {PRACTICE.returnGuide}로 돌아와 QR 찍기</b></li>
        </ol>
        <div className="rm-nav">
          <button className="btn-line" onClick={() => go('home')}>‹ 다시 고를래요</button>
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
      <h3 className="rm-title">📋 {me.name} 님의 오늘 일정표</h3>
      <ol className="rm-path">
        {CHAPTERS.map(ch => {
          const ok = chOk(ch), isNext = nextCh?.id === ch.id;
          return (
            <li key={ch.id} className={ok ? 'ok' : isNext ? 'next' : ''}>
              <span className="rm-dot">{ok ? '✔' : ch.no}</span>
              <div>
                <small>챕터 {ch.no} · {ch.name}{ok ? ' · 필수 완료 ✓' : ''}</small>
                {!picks[ch.id].length && (
                  <div className="rm-item">
                    <b>아직 고른 것이 없어요</b>
                    <button className="btn-line" onClick={() => { setDraft(picksOf(me)); go(ch.id === 'think' ? 0 : ch.id === 'pledge' ? 3 : 1); }}>👉 고르러 가기</button>
                  </div>
                )}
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
      <button className="btn-line" onClick={() => { setDraft(picksOf(me)); setWays([...new Set(picksOf(me).think.map(id => byId(id).group))]); go('home'); }}>✏️ 오늘 할 것 다시 고르기</button>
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
        : <p className="small">🎉 정한 미션을 모두 끝냈어요! {PRACTICE.endClock}까지 {PRACTICE.returnGuide}로 돌아와 QR을 찍어 주세요.</p>}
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
