'use client';
import { useEffect, useRef, useState } from 'react';
import { PLACES, PRACTICE, passMinutes, ALL_MISSIONS, requiredOk } from '../lib/content';
import { elapsedMin } from '../lib/store';

const hm = t => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

// 글을 눌러 고치는 칸: 다른 곳을 누를 때 저장, 붙여넣기는 글자만
function EditableText({ value, onChange, className }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current && ref.current.textContent !== value) ref.current.textContent = value; }, [value]);
  return (
    <span ref={ref} className={`editable ${className || ''}`} contentEditable suppressContentEditableWarning
      onBlur={e => { const t = e.currentTarget.textContent.trim(); if (t) onChange(t); else e.currentTarget.textContent = value; }}
      onPaste={e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); }}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />
  );
}

// 실습 인정 패스 증명서 — 교실 도착을 찍고 인정 시간을 채웠을 때만 보인다
export default function Certificate({ me, onName, onBack }) {
  const paper = useRef(null);
  const [img, setImg] = useState('');
  const [blob, setBlob] = useState(null);
  const [making, setMaking] = useState(true);
  const name = me.certName || me.name;
  const mins = elapsedMin(me);
  const ok = !!me.returnedAt && mins >= passMinutes() && requiredOk(me.done);
  const found = ALL_MISSIONS.filter(m => me.done?.[m.id]).length;
  const logs = Object.values(me.logs || {});
  const talks = logs.filter(l => l.kind === 'talk' || l.kind === 'voice').length;
  const d = new Date(me.returnedAt || Date.now());
  const dateText = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;

  // 저장 단추를 누른 뒤 만들면 크롬이 내려받기를 막으므로, 미리 그림을 만들어 둔다
  useEffect(() => {
    if (!ok) return;
    let dead = false;
    setMaking(true);
    (async () => {
      await document.fonts?.ready;
      const { default: html2canvas } = await import('html2canvas');
      const el = paper.current;
      el.classList.add('shooting');
      const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#fffdf6', useCORS: true });
      el.classList.remove('shooting');
      if (dead) return;
      setImg(canvas.toDataURL('image/jpeg', 0.92));
      canvas.toBlob(b => { if (!dead) { setBlob(b); setMaking(false); } }, 'image/jpeg', 0.92);
    })().catch(() => { if (!dead) setMaking(false); });
    return () => { dead = true; };
  }, [name, ok]);

  if (!ok) {
    return (
      <div className="page center">
        <h1>아직 증명서가 없어요</h1>
        <p className="muted">실습 {passMinutes()}분 이상 + 필수 미션 4가지를 하고 {PRACTICE.room}에 돌아와 도착을 찍으면 나와요.</p>
        <button className="big" onClick={onBack}>돌아가기</button>
      </div>
    );
  }

  const file = blob ? new File([blob], `숭실캠퍼스실습_패스증명서_${name}.jpg`, { type: 'image/jpeg' }) : null;
  const canShare = !!file && typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] });

  return (
    <div className="page">
      <header className="bar"><button className="plain" onClick={onBack}>← 돌아가기</button><b>실습 인정 패스 증명서</b></header>
      <p className="muted">✏️ 이름을 누르면 바로 고칠 수 있어요.</p>

      <div className="cert" ref={paper}>
        <p className="cert-top">PRACTICE PASS</p>
        <h2>실습 인정 패스 증명서</h2>
        <p className="cert-sid">학번 {me.sid}</p>
        <p className="cert-name"><EditableText value={name} onChange={onName} /></p>
        <p className="cert-body">위 사람은 숭실대학교 캠퍼스 실습에서<br />{hm(me.startedAt)} ~ {hm(me.returnedAt)} 동안 <b>{mins}분</b>의 실습을 수행하여<br />인정 기준({passMinutes()}분)과 필수 미션을 충족하였기에 이 증명서를 드립니다.</p>
        <div className="cert-stats">
          <span><b>{found}</b>미션 완료</span>
          <span><b>{talks}</b>토론 참여</span>
          <span><b>{logs.length}</b>활동 인증</span>
        </div>
        <div className="cert-chars">{PLACES.map(p => <img key={p.id} src={p.char.img} alt="" className={me.done?.[p.id] ? '' : 'dim'} />)}</div>
        <p className="cert-date">{dateText}</p>
        <p className="cert-org">숭실대학교 교육대학원 유아교육전공<br />2026-2학기 현장역량강화 프로그램</p>
      </div>

      {making && <p className="muted center-text">증명서를 만들고 있어요…</p>}
      {!making && blob && (
        <div className="cert-actions">
          {canShare && <button className="big" onClick={() => navigator.share({ files: [file], title: '실습 인정 패스 증명서' }).catch(() => {})}>📲 사진으로 저장·공유</button>}
          <a className={canShare ? 'btn-sub' : 'big'} href={img} download={file.name}>📥 파일로 내려받기</a>
          <p className="small">안 되면 아래 그림을 길게 눌러 저장해 주세요.</p>
          <img className="cert-result" src={img} alt="실습 인정 패스 증명서 그림" />
        </div>
      )}
      {!making && !blob && <p className="warn">증명서 그림을 만들지 못했어요. 이 화면을 캡처해 주세요.</p>}
    </div>
  );
}
