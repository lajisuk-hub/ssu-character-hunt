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
    hint: '학생들이 모이는 곳(4층 기념품샵은 토요일 쉬어요) — 📍 학생회관 근처만 가도 찾을 수 있어요', symbol: '학생회관 입구의 건물 이름', char: { name: '새싹이', img: '/chars/ok-baby.png' },
    mission: { type: 'text', q: '숭실대 유아교육전공의 가장 큰 자랑은 무엇일까요?' },
  },
  {
    id: 'jinri', name: '진리관', lat: 37.4969098, lng: 126.9574665,
    hint: '짙은 회색 벽돌 강의동', char: { name: '친구', img: '/chars/ok-girl.png' },
    mission: { type: 'text', q: '오늘 워크숍에서 우리 원에 바로 적용하고 싶은 것 하나를 적어 주세요.' },
  },
  // ▼ 12/12 실습용으로 원장님이 정한 곳(2026-12-07)
  {
    id: 'maru', name: '숭실마루', lat: 37.4962615, lng: 126.9586203, near: 70,
    hint: '중앙도서관 안 카페·쉼터 — 📍 도서관 근처만 가도 캐릭터를 찾을 수 있어요', symbol: '숭실마루 간판이나 카페 안 모습', char: { name: '진홍이', img: '/chars/ok-boy.png' },
    mission: { type: 'text', q: '학교에 다니는 동안 가장 기억에 남은 활동은 무엇인가요?' },
  },
  {
    id: 'baekma', name: '백마상', lat: 37.4966, lng: 126.957383, near: 50,
    hint: '캠퍼스 한가운데 달리는 말 조각상, 숭실대의 상징', symbol: '백마상(달리는 말 조각상)', char: { name: '기록이', img: '/chars/ok-girok.png' },
    mission: { type: 'text', q: '유아교육전공 남자 교수님의 성함은 무엇일까요?' },
  },
  {
    id: 'bestshot', name: '최고의 한 컷', lat: 37.49697, lng: 126.9584, near: 80,
    hint: '⭐ 필수! 웨스트민스터홀 · 조만식기념관 · 슈파크 사이에서 오늘을 기념할 사진 찍기', symbol: '웨스트민스터홀의 파란 유리벽이나 조만식기념관 건물', char: { name: '친구', img: '/chars/ok-girl.png' },
    mission: { type: 'photo', q: '최고의 한 컷! 오늘을 기념할 사진 한 장 찍어 주세요! 전시회장에 전시가 됩니다!' },
  },
];

// 「숭실대 찾기」로 쓸 장소 3곳(바꾸려면 아래 id만 고치면 된다)
export const PLACES = ALL_PLACES.filter(p => ['maru', 'baekma', 'bestshot', 'student'].includes(p.id))
  .sort((a, b) => ['maru', 'baekma', 'bestshot', 'student'].indexOf(a.id) - ['maru', 'baekma', 'bestshot', 'student'].indexOf(b.id));
export const placeById = id => PLACES.find(p => p.id === id);
// symbol: 위치가 안 잡혀 「직접 찾기」를 할 때 그곳에 왔다는 증거로 찍는 상징물
export const NEAR_METERS = 40;      // 장소에서 이만큼 안에 들어오면 캐릭터가 나타난다(장소마다 near 로 넓힐 수 있음)
export const TYPE_LABEL = { quiz: '퀴즈', photo: '사진', text: '글쓰기', ai: 'AI 과제', video: '영상', find: '사진+글', pair: '짝 토론', room: '토론방', gallery: '사진 전시', pledge: '다짐' };

// ── 캠퍼스 실습(2시간 자유 실습) 설정 ──────────────────────────────
export const PRACTICE = {
  minutes: 120,          // 실습 시간
  passRate: 0.8,         // 이만큼 채우면 실습 인정(120분 × 0.8 = 96분)
  backCode: 'SSU1212',   // 교실 QR에 들어가는 돌아옴 코드(QR 주소: /back?c=SSU1212)
  room: '조만식기념관 3층 12327호', // 돌아올 곳(원장님 확정 12-08)
  wrapNotice: '여기서 나눈 이야기는 17:00 마무리 정리 시간에 함께 정리합니다.',
  warnClock: '16:30',    // 이 시각에 모두에게 「30분 남았어요」 알림
  endClock: '17:00',     // 이 시각에 모두에게 「끝났어요, 돌아오세요」 알림
  returnGuide: '조만식기념관 3층 12327호', // 돌아올 곳 안내(원장님 확정 12-08)
};
// 처음 화면에 나오는 원장님 안내 글
export const INTRO_TEXT = [
  '15시~17시까지 자율역량강화 시간입니다.',
  '자신이 하고자 하는 것을 먼저 계획하세요.',
  '자유롭게 하되 시간을 잘 체크하시면 됩니다.',
];
// 3D 토론 쉼터(교사쉼터) 주소 — 방 번호·학번·이름을 붙여 연다
export const VILLAGE_URL = 'https://teacher-rest-village.vercel.app/';
export const passMinutes = () => Math.round(PRACTICE.minutes * PRACTICE.passRate);

// 토론 쉼터: 지도 위 쉼터에 가도 되고, 카페·식당 등 어디서든 같은 방에 들어가 이야기할 수 있다.
// lat/lng 가 있으면 지도에 💬 표시가 생긴다.
export const TALKS = [
  { id: 't1', name: '토론방 ① 인공지능', lat: 37.4958, lng: 126.95785, place: '한경직기념관 앞마당',
    topic: '인공지능과 함께하면서 도움이 되나요, 더 힘들어지나요? 그 이유는요?' },
  { id: 't2', name: '토론방 ② 직업의 변화', lat: 37.49695, lng: 126.95685, place: '학생회관 앞',
    topic: '앞으로의 직업에는 어떤 변화가 있을까요? 왜 그렇게 생각하나요?' },
  { id: 't3', name: '토론방 ③ 아이들의 20년 뒤', lat: 37.49615, lng: 126.9589, place: '중앙도서관 옆',
    topic: '우리와 함께하는 아이들의 20년 뒤에는 무엇이 달라져 있을까요? 그리고 달라지지 않는 것은 무엇일까요?' },
  { id: 't4', name: '토론방 ④ 변하지 않는 것', lat: null, lng: null, place: '카페 어디서나',
    topic: '예전이나 지금이나 앞으로나, 변하지 않는 중요한 것은 무엇일까요?' },
];
// ↑ 방 질문을 바꾸면 3D 쉼터(teacher-rest-village의 ssu.js)도 같이 바꿀 것
export const talkById = id => TALKS.find(t => t.id === id);

// 계획에 넣을 수 있는 자유 활동(장소·쉼터 말고)
export const FREE_ACTS = [
  { id: 'meal', name: '🍚 식사' },
  { id: 'cafe', name: '☕ 차 마시기·카페' },
  { id: 'walk', name: '🚶 캠퍼스 산책' },
  { id: 'free', name: '✏️ 기타(직접 적기)' },
];

// ── 미션 고르기: 원장님이 정한 순서(2026-12-08) — 하고 싶은 것을 골라서 한다 ──────────
// 영상 → 질문 골라 생각 정리 → 짝 토론(녹음+정리본) → 여럿이 토론방 → 숭실대 찾기 → 사진 전시회 → 나만의 것 → 1년 뒤 다짐
// 영상: youtube 칸에 유튜브 주소나 영상 번호를 넣으면 화면에 영상이 나온다(비어 있으면 「영상 준비 중」).
// noEmbed: true — 올린 사람이 다른 사이트 재생을 막은 영상. 사진+「유튜브에서 보기」 단추로 보여 준다.
export const MISSION_GROUPS = [
  { id: 'video', name: '🎬 영상 보고 답하기', desc: '짧은 영상을 보고 질문에 답해요.', items: [
    { id: 'v1', title: '영상 ①', kw: '아무도 모르는 세상이 온다면?', youtube: 'https://youtu.be/vtEshhBpAg8', noEmbed: true, type: 'video', q: '영상을 보고 여러분의 생각은?' },
    { id: 'v2', title: '영상 ②', kw: '사람의 지능이 낮아지고 있다', youtube: 'https://youtu.be/N-Nty27NhSk', type: 'video', q: '여러분은 지금 뭐가 가장 공감 가나요?' },
    { id: 'v3', title: '영상 ③', kw: '생각의 멸종: 생각을 멈춘 아이들', youtube: 'https://youtu.be/5IahS-ThhBY', type: 'video', q: '영상을 보고 떠오른 걱정이나 질문이 있다면 적어 주세요.' },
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
  { id: 'pair', name: '🎙 짝과 토론하기', desc: '동료 한 명과 질문 하나를 골라 이야기 나누고, 녹음과 정리본을 올려요.', items: [
    { id: 'p1', title: '짝 토론 ①', type: 'pair', q: '질문을 하나 골라 동료와 이야기 나누고 녹음해요. 끝나면 나눈 이야기를 정리해서 올려요.' },
    { id: 'p2', title: '짝 토론 ②', type: 'pair', q: '다른 동료와 또 다른 질문으로 한 번 더 나눠 봐요.' },
  ] },
  { id: 'room', name: '👥 여럿이 토론방', desc: '마음에 드는 질문의 방에 들어가 여러 명이 함께 이야기해요. 3D 쉼터로도 들어갈 수 있어요.',
    items: TALKS.map(t => ({ id: t.id, title: t.name, type: 'room', q: t.topic, talk: t })) },
  { id: 'campus', name: '🏫 숭실대 찾기', desc: '지도를 보고 캠퍼스에 숨은 캐릭터를 찾아요. 건물 안까지 안 들어가도 근처에만 가면 열려요 — 「지도에서 찾기」 → 「📷 캐릭터 찾기」만 누르면 돼요. 글쓰기 답은 5자 이상 적어 주세요.', items: PLACES.map(p => ({ id: p.id, title: p.name, type: 'place', q: p.hint, place: p })) },
  { id: 'gallery', name: '📸 우리들의 사진 전시회', desc: '📸 오늘을 기념할 사진을 찍어 주세요! 함께한 사람·장면·공간 무엇이든 좋아요. 제목을 붙이면 사진 전시회에 전시돼요.', items: [
    { id: 'g1', title: '오늘을 기념하는 사진 ①', type: 'gallery', q: '함께한 동기·선생님, 웃음이 터진 순간, 오늘 마음에 남은 공간 무엇이든 좋아요. 찍은 사진은 사진 전시회에 전시됩니다.' },
    { id: 'g2', title: '오늘을 기념하는 사진 ②', type: 'gallery', q: '한 장 더! 오늘을 기념할 또 다른 순간을 찍어 주세요. 사진 전시회에 전시됩니다.' },
    { id: 'g3', title: '오늘을 기념하는 사진 ③', type: 'gallery', q: '마지막 한 장! 1년 뒤에 꺼내 보고 싶은 오늘의 장면을 찍어 주세요. 사진 전시회에 전시됩니다.' },
  ] },
  { id: 'pledge', name: '✈️ 1년 뒤 나의 다짐', desc: '1년 뒤의 나에게 다짐을 적어요. 보내면 숭실 캠퍼스 하늘을 종이비행기로 날아다녀요.', items: [
    { id: 'd1', title: '1년 뒤 나의 다짐', type: 'pledge', q: '1년 뒤의 나는 어떤 모습이면 좋겠나요? 나에게 보내는 다짐을 적어 주세요. 적으면 이루어집니다 ✨' },
  ] },
];
export const ALL_MISSIONS = MISSION_GROUPS.flatMap(g => g.items.map(it => ({ ...it, group: g.id, groupName: g.name })));
export const missionById = id => ALL_MISSIONS.find(m => m.id === id);

// ── 필수 4가지(원장님 2026-12-08): 시간(96분)과 함께 이것을 다 해야 패스 증명서가 나온다 ──
const idsOf = (...groups) => MISSION_GROUPS.filter(g => groups.includes(g.id)).flatMap(g => g.items.map(it => it.id));
export const REQUIRED = [
  { id: 'think', label: '생각 나누기 1개', desc: '영상·질문을 보고 혼자 생각 적기 / 짝 토론 / 여럿이 토론방 중 1개', ids: idsOf('video', 'question', 'pair', 'room') },
  { id: 'campus', label: '숭실대 찾기 「최고의 한 컷」', desc: '사진 찍는 곳 「최고의 한 컷」은 꼭(원장님 12-09)', ids: ['bestshot'] },
  { id: 'gallery', label: '사진 전시회 1장', desc: '오늘을 기념하는 사진 1장', ids: idsOf('gallery') },
  { id: 'pledge', label: '1년 뒤 나의 다짐', desc: '다짐 남기기', ids: idsOf('pledge') },
];
export const requiredStatus = done => REQUIRED.map(r => ({ ...r, ok: r.ids.some(id => done?.[id]) }));
export const requiredOk = done => requiredStatus(done).every(r => r.ok);
// 패스 인정: 실습 시간을 채우고 교실 QR을 찍으면 인정(미션을 다 못 해도 인정 — 원장님 2026-12-09)
export const passOk = (me, mins) => !!me?.returnedAt && mins >= passMinutes();
// 묶음별 「필수」 표시 글자
export const REQUIRED_TAG = { video: '생각 나누기 · 이 중 1개 필수', question: '생각 나누기 · 이 중 1개 필수', pair: '생각 나누기 · 이 중 1개 필수', room: '생각 나누기 · 이 중 1개 필수', campus: '「최고의 한 컷」 필수', gallery: '필수 · 1장', pledge: '필수' };
// 다짐 종이비행기 색(ssu-village pledge.js PASTEL과 같은 목록, 원장님 12-09)
export const PLANE_COLORS = [
  { c: '#ffffff', n: '하양' }, { c: '#ffc9d2', n: '분홍' }, { c: '#ffe08a', n: '노랑' }, { c: '#bfe8b8', n: '연두' }, { c: '#b9d8ff', n: '하늘' },
  { c: '#d9c6ff', n: '보라' }, { c: '#ffcfa8', n: '살구' }, { c: '#b5ece6', n: '민트' }, { c: '#ff8fa3', n: '진분홍' }, { c: '#7fb8ff', n: '파랑' },
];
// 다짐 종이비행기 그림 4종(원장님 그림 12-09, public/planes · ssu-village/planes 같은 파일)
export const PLANES = [
  { id: 'p1', n: '노랑 별 비행기' }, { id: 'p2', n: '분홍 꽃 비행기' }, { id: 'p3', n: '하늘 하트 비행기' }, { id: 'p4', n: '크림 별 비행기' },
];
export const youtubeId = s => { const m = String(s || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(s || '') ? s : ''; };

// 첫 화면에 나오는 우리아이들 캐릭터
export const HERO_CHARS = ['/chars/ok-girok.png', '/chars/ok-boy.png', '/chars/ok-girl.png', '/chars/ok-baby.png'];
