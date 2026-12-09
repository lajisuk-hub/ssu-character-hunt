// 학생용 사용법 영상(3분 41초) — 앱 첫 화면·안내·미션 화면의 「사용법 영상」 단추가 여기로 온다
export const metadata = { title: '숭실 캠퍼스 실습 · 사용법 영상' };

export default function Guide() {
  return (
    <main className="page guide-page">
      <a className="plain" href="/">← 실습 앱으로</a>
      <h1>🎬 사용법 영상</h1>
      <p className="muted">숭실 캠퍼스 실습 앱을 처음부터 끝까지 보여 드려요. (3분 41초 · 소리를 켜 주세요)</p>
      <video src="/guide.mp4" poster="/guide.jpg" controls playsInline preload="metadata" style={{ width: '100%', borderRadius: 14, background: '#000' }} />
      <div className="req-box">
        <h3>✅ 꼭 기억해요</h3>
        <ol>
          <li>「실습 시작」을 누르면 시간이 재져요 (QR 필요 없음)</li>
          <li>「오늘 할 것」 3가지를 골라 나의 오늘 일정표 만들기 — 생각 나누기 · 숭실대 찾기(「최고의 한 컷」 꼭) · 1년 뒤 다짐(꼭)</li>
          <li>실습 96분 이상</li>
          <li>17:00까지 조만식기념관 3층 12327호로 돌아와 QR 찍기</li>
          <li>궁금한 건 「🙋 관리자 문의」 단추로 남기기</li>
        </ol>
      </div>
      <a className="big link-btn" href="/" style={{ textAlign: 'center' }}>실습 앱으로 가기</a>
    </main>
  );
}
