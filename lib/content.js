// 장소·캐릭터·미션 — 원장님 그림과 미션이 정해지면 이 파일만 바꾸면 된다.
// img: public/chars 안의 그림 파일 / type: quiz(객관식) · photo(사진) · text(글) · ai(AI 활용 과제)
// 위도·경도는 숭실대 홈페이지 캠퍼스맵 기준(숭실 마을과 같은 값).
export const ALL_PLACES = [
  {
    id: 'westminster', name: '웨스트민스터홀', lat: 37.4967804, lng: 126.9584436,
    hint: '파란 유리 건물, 교육대학원이 있는 곳', char: { name: '기록이', img: '/chars/ok-girok.png' },
    mission: {
      type: 'quiz', q: '유아교육 현장에서 AI를 쓸 때 가장 먼저 지켜야 할 것은 무엇일까요?',
      options: ['아이의 개인정보 보호', '가장 비싼 도구 고르기', '모든 수업을 AI로 바꾸기', '답을 그대로 쓰기'],
      answer: 0, explain: '아이의 이름·사진 같은 개인정보는 AI에 넣기 전에 꼭 지우거나 바꿔 주세요.',
    },
  },
  {
    id: 'library', name: '중앙도서관', lat: 37.4962615, lng: 126.9586203,
    hint: '조용한 자료의 집', char: { name: '진홍이', img: '/chars/ok-boy.png' },
    mission: { type: 'ai', q: 'AI에게 「만 3세 그림책 활동 아이디어 3가지」를 물어보고, 받은 답을 붙여 넣어 주세요.' },
  },
  {
    id: 'mirae', name: '미래관', lat: 37.4956307, lng: 126.9583674,
    hint: '하얀 외벽의 강의동', char: { name: '친구', img: '/chars/ok-girl.png' },
    mission: { type: 'text', q: '10년 뒤 어린이집 교실에서 AI는 어떤 모습일까요? 한두 문장으로 적어 주세요.' },
  },
  {
    id: 'hankj', name: '한경직기념관', lat: 37.4956196, lng: 126.9576165,
    hint: '앞마당이 있는 기념관', char: { name: '기록이', img: '/chars/ok-girok.png' },
    mission: { type: 'photo', q: '이곳에서 아이들에게 보여 주고 싶은 가을을 사진으로 찍어 올려 주세요.' },
  },
  {
    id: 'baird', name: '베어드홀', lat: 37.4965129, lng: 126.9563359,
    hint: '대학본부가 있는 건물', char: { name: '새싹이', img: '/chars/ok-baby.png' },
    mission: {
      type: 'quiz', q: 'AI가 만들어 준 활동 계획안을 교실에서 쓰기 전에 교사가 해야 할 일은?',
      options: ['그대로 복사한다', '우리 반 아이들에게 맞는지 살펴보고 고친다', '다른 AI에게만 다시 묻는다', '아이들에게 고르게 한다'],
      answer: 1, explain: '우리 반 아이들을 가장 잘 아는 사람은 선생님이에요. 마지막 판단은 교사의 몫입니다.',
    },
  },
  {
    id: 'field', name: '대운동장', lat: 37.4973346, lng: 126.9560911,
    hint: '넓게 트인 운동장', char: { name: '진홍이', img: '/chars/ok-boy.png' },
    mission: { type: 'photo', q: '바깥놀이 아이디어가 떠오르는 장면을 사진으로 찍어 올려 주세요.' },
  },
  {
    id: 'student', name: '학생회관', lat: 37.4970898, lng: 126.9570321,
    hint: '학생들이 모이는 곳(4층에 기념품샵 — 토요일은 쉬어요)', char: { name: '새싹이', img: '/chars/ok-baby.png' },
    mission: { type: 'ai', q: 'AI에게 「학부모님께 보낼 겨울방학 안내문 첫 문장」을 부탁하고, 마음에 드는 답을 붙여 넣어 주세요.' },
  },
  {
    id: 'jinri', name: '진리관', lat: 37.4969098, lng: 126.9574665,
    hint: '짙은 회색 벽돌 강의동', char: { name: '친구', img: '/chars/ok-girl.png' },
    mission: { type: 'text', q: '오늘 워크숍에서 우리 원에 바로 적용하고 싶은 것 하나를 적어 주세요.' },
  },
  // ▼ 12/12 실습용으로 원장님이 정한 곳(2026-12-07)
  {
    id: 'maru', name: '숭실마루', lat: 37.4962615, lng: 126.9586203, near: 70,
    hint: '중앙도서관 안 카페·쉼터', char: { name: '진홍이', img: '/chars/ok-boy.png' },
    mission: { type: 'text', q: '숭실마루에 앉아 차 한 잔과 함께, 지금 내 마음 날씨를 한 줄로 적어 주세요. (예: 맑음 — 발표를 마쳐서 홀가분해요)' },
  },
  {
    id: 'baekma', name: '백마상', lat: 37.4966, lng: 126.957383, near: 50,
    hint: '캠퍼스 한가운데 달리는 말 조각상, 숭실대의 상징', char: { name: '기록이', img: '/chars/ok-girok.png' },
    mission: {
      type: 'quiz', q: '백마상은 숭실의 오랜 역사를 상징해요. 숭실대학교가 처음 세워진 해는 언제일까요?',
      options: ['1897년', '1945년', '1954년', '1988년'],
      answer: 0, explain: '숭실은 1897년 평양에서 시작된, 우리나라에서 가장 오래된 대학 가운데 하나예요.',
    },
  },
  {
    id: 'bestshot', name: '최고의 한 컷', lat: 37.49697, lng: 126.9584, near: 80,
    hint: '웨스트민스터홀 · 조만식기념관 · 슈파크 사이', char: { name: '친구', img: '/chars/ok-girl.png' },
    mission: { type: 'photo', q: '웨스트민스터홀 · 조만식기념관 · 슈파크 사이에서 내가 찾은 가장 멋진 장면을 찍어 올려 주세요. 마무리 시간에 함께 봐요!' },
  },
];

// 「숭실대 찾기」로 쓸 장소 3곳(바꾸려면 아래 id만 고치면 된다)
export const PLACES = ALL_PLACES.filter(p => ['maru', 'baekma', 'bestshot', 'student'].includes(p.id))
  .sort((a, b) => ['maru', 'baekma', 'bestshot', 'student'].indexOf(a.id) - ['maru', 'baekma', 'bestshot', 'student'].indexOf(b.id));;
export const placeById = id => PLACES.find(p => p.id === id);
export const NEAR_METERS = 40;      // 장소에서 이만큼 안에 들어오면 캐릭터가 나타난다(장소마다 near 로 넓힐 수 있음)
export const TYPE_LABEL = { quiz: '퀴즈', photo: '사진', text: '글쓰기', ai: 'AI 과제', video: '영상', find: '사진+글' };

// ── 캠퍼스 실습(2시간 자유 실습) 설정 ──────────────────────────────
export const PRACTICE = {
  minutes: 120,          // 실습 시간
  passRate: 0.8,         // 이만큼 채우면 실습 인정(120분 × 0.8 = 96분)
  backCode: 'SSU1212',   // 교실 QR에 들어가는 돌아옴 코드(QR 주소: /back?c=SSU1212)
  room: '교실',           // 돌아올 곳 이름 — 정해지면 바꾸기
  wrapNotice: '여기서 나눈 이야기는 17:00 마무리 정리 시간에 함께 정리합니다.',
};
export const passMinutes = () => Math.round(PRACTICE.minutes * PRACTICE.passRate);

// 토론 쉼터: 지도 위 쉼터에 가도 되고, 카페·식당 등 어디서든 같은 방에 들어가 이야기할 수 있다.
// lat/lng 가 있으면 지도에 💬 표시가 생긴다.
export const TALKS = [
  { id: 't1', name: '쉼터 ① 한경직기념관 앞마당', lat: 37.4958, lng: 126.95785,
    topic: 'AI가 만들어 준 활동 계획안, 우리 반에 그대로 써도 될까요? 그대로 쓰면 안 되는 이유와 고쳐 쓰는 나만의 기준을 나눠 보세요.' },
  { id: 't2', name: '쉼터 ② 학생회관 앞', lat: 37.49695, lng: 126.95685,
    topic: '아이의 사진·이름·관찰기록을 AI에 넣어도 될까요? 어디까지 괜찮고, 어디부터 조심해야 할까요?' },
  { id: 't3', name: '쉼터 ③ 중앙도서관 옆', lat: 37.49615, lng: 126.9589,
    topic: 'AI가 많은 일을 대신하는 시대에, 교사만이 할 수 있는 일은 무엇일까요?' },
  { id: 't4', name: '카페 토론방', lat: null, lng: null,
    topic: '오늘 발표 가운데 우리 원에 꼭 가져가고 싶은 것 하나와 그 이유를 나눠 보세요.' },
];
export const talkById = id => TALKS.find(t => t.id === id);

// 계획에 넣을 수 있는 자유 활동(장소·쉼터 말고)
export const FREE_ACTS = [
  { id: 'meal', name: '🍚 식사' },
  { id: 'cafe', name: '☕ 차 마시기·카페' },
  { id: 'walk', name: '🚶 캠퍼스 산책' },
  { id: 'free', name: '✏️ 기타(직접 적기)' },
];

// ── 미션 고르기: 네 묶음(영상 3 · 질문 8 · 숭실대 찾기 4 · 나만의 것 3), 하고 싶은 것을 골라서 한다 ──────────
// 영상: youtube 칸에 유튜브 주소나 영상 번호를 넣으면 화면에 영상이 나온다(비어 있으면 「영상 준비 중」).
// noEmbed: true — 올린 사람이 다른 사이트 재생을 막은 영상. 사진+「유튜브에서 보기」 단추로 보여 준다.
export const MISSION_GROUPS = [
  { id: 'video', name: '🎬 영상 보고 답하기', desc: '짧은 영상을 보고 질문에 답해요.', items: [
    { id: 'v1', title: '영상 ①', youtube: 'https://youtu.be/vtEshhBpAg8', noEmbed: true, type: 'video', q: '영상을 보고 여러분의 생각은?' },
    { id: 'v2', title: '영상 ②', youtube: 'https://youtu.be/N-Nty27NhSk', type: 'video', q: '여러분은 지금 뭐가 가장 공감 가나요?' },
    { id: 'v3', title: '영상 ③', youtube: '', type: 'video', q: '영상을 보고 떠오른 걱정이나 질문이 있다면 적어 주세요.' },
  ] },
  { id: 'question', name: '❓ 생각할 질문', desc: '마음에 닿는 질문을 골라 생각을 적어요.', items: [
    { id: 'q1', title: '질문 ①', type: 'text', q: '내 삶이 1년 뒤 끝난다면, 지금의 걱정 중 무엇이 더 이상 중요하지 않게 될까요?' },
    { id: 'q2', title: '질문 ②', type: 'text', q: '내 아이가 훗날 지금의 나와 똑같은 삶을 살아간다면, 아이에게 무엇을 바꾸라고 조언하겠어요? 그 이유는요?' },
    { id: 'q3', title: '질문 ③', type: 'text', q: '삶의 여러 사건이 나를 바꾸기 전, 예전의 내가 그리웠던 적이 있나요?' },
    { id: 'q4', title: '질문 ④', type: 'text', q: '인공지능과 함께하면서 도움이 되나요, 더 힘들어지나요? 그 이유는요?' },
    { id: 'q5', title: '질문 ⑤', type: 'text', q: '앞으로의 직업에는 어떤 변화가 있을까요? 왜 그렇게 생각하나요?' },
    { id: 'q6', title: '질문 ⑥', type: 'text', q: '우리와 함께하는 아이들의 20년 뒤에는 무엇이 달라져 있을까요? 그리고 달라지지 않는 것은 무엇일까요?' },
    { id: 'q7', title: '질문 ⑦', type: 'text', q: '예전이나 지금이나 앞으로나, 변하지 않는 중요한 것은 무엇일까요?' },
    { id: 'q8', title: '질문 ⑧', type: 'text', q: '나의 27년 포부! 무엇이든 적어 보세요. 적으면 이루어집니다 ✨' },
  ] },
  { id: 'campus', name: '🏫 숭실대 찾기', desc: '지도를 보고 캠퍼스에 숨은 캐릭터를 찾아요.', items: PLACES.map(p => ({ id: p.id, title: p.name, type: 'place', q: p.hint, place: p })) },
  { id: 'personal', name: '🔍 나만의 것 찾기', desc: '캠퍼스에서 나에게 의미 있는 것을 찾아 사진으로 남겨요.', items: [
    { id: 'f1', title: '나를 닮은 것', type: 'find', q: '캠퍼스에서 지금의 나를 닮은 것을 찾아 사진을 찍고, 왜 닮았는지 한 줄로 적어 주세요.' },
    { id: 'f2', title: '아이들에게 보여 주고 싶은 것', type: 'find', q: '우리 반 아이들에게 꼭 보여 주고 싶은 장면을 찾아 찍고, 아이들과 어떤 이야기를 나누고 싶은지 적어 주세요.' },
    { id: 'f3', title: '오늘 나에게 쉼을 준 것', type: 'find', q: '오늘 나에게 쉼이 된 곳이나 물건을 찾아 찍고, 그 느낌을 한 줄로 적어 주세요.' },
  ] },
];
export const ALL_MISSIONS = MISSION_GROUPS.flatMap(g => g.items.map(it => ({ ...it, group: g.id, groupName: g.name })));
export const missionById = id => ALL_MISSIONS.find(m => m.id === id);
export const youtubeId = s => { const m = String(s || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(s || '') ? s : ''; };

// 첫 화면에 나오는 우리아이들 캐릭터
export const HERO_CHARS = ['/chars/ok-girok.png', '/chars/ok-boy.png', '/chars/ok-girl.png', '/chars/ok-baby.png'];
