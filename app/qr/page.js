'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { PRACTICE, passMinutes } from '../../lib/content';

// 인쇄해서 붙이는 QR 두 장: ① 참가(앱 열기) ② 교실 도착
export default function QrPage() {
  const [qr, setQr] = useState({ join: '', back: '' });
  useEffect(() => {
    const o = location.origin;
    Promise.all([
      QRCode.toDataURL(o, { width: 600, margin: 1 }),
      QRCode.toDataURL(`${o}/back?c=${PRACTICE.backCode}`, { width: 600, margin: 1 }),
    ]).then(([join, back]) => setQr({ join, back })).catch(() => {});
  }, []);
  return (
    <main className="qr-sheet">
      <p className="no-print small">이 화면을 인쇄하면 A4 두 장(참가용·도착용)이 나와요. <button onClick={() => window.print()}>🖨️ 인쇄</button></p>
      <section>
        <p className="eyebrow">숭실대학교 교육대학원 유아교육전공 · 캠퍼스 실습</p>
        <h1>① 실습 시작</h1>
        {qr.join && <img src={qr.join} alt="참가 QR" />}
        <p>휴대폰 카메라로 찍고 <b>학번·이름</b>을 넣은 뒤 <b>「실습 시작」</b>을 눌러 주세요.</p>
      </section>
      <section>
        <p className="eyebrow">숭실대학교 교육대학원 유아교육전공 · 캠퍼스 실습</p>
        <h1>② {PRACTICE.room} 도착</h1>
        {qr.back && <img src={qr.back} alt="도착 QR" />}
        <p>돌아오면 이 QR을 찍어 주세요. 실습 {passMinutes()}분 이상 + 필수 미션 4가지를 했으면 <b>패스 증명서</b>가 나와요.</p>
        <p className="code">도착 코드 <b>{PRACTICE.backCode}</b></p>
      </section>
    </main>
  );
}
