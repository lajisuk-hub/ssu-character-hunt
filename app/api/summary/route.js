// 토론방 글을 AI(claude-sonnet-5)가 읽고 「토론 흐름」을 정리한다. 원장님 모아 보기에서만 부른다.
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const PROMPT = (room, topic, lines) => `숭실대 교육대학원 유아교육 전공 수강생(현직 어린이집 교사·원장)들이 온라인 토론방에서 나눈 이야기다.
방: ${room}
토론 질문: ${topic}

[대화 기록 — 시각 / 이름 / 내용]
${lines}

이 토론을 강의 마무리 시간에 화면에 띄워 함께 볼 수 있게 한국어로 정리하라. 설명·인사·거절 문장 없이 아래 형식 그대로 쓴다.
큰따옴표는 쓰지 말고, 인용할 때는 「」를 쓴다. 기록에 없는 내용은 지어내지 않는다. 녹음·사진은 내용을 알 수 없으니 「녹음으로 의견을 나눔」 정도로만 언급한다.

■ 한 줄 요약
(토론 전체를 한 문장으로)

■ 토론의 흐름
1. (처음 나온 생각 — 누가 무엇을 말했는지)
2. (그다음 이어진 생각, 맞장구·반론·질문)
3. … (흐름이 바뀐 순간을 중심으로 3~6단계)

■ 주요 의견
- (서로 다른 관점 2~4가지, 말한 사람 이름 함께)

■ 함께 얻은 생각
- (공통으로 모인 결론이나 새로 알게 된 점 1~3가지)

■ 더 이야기해 볼 질문
- (마무리 시간에 이어서 물어볼 만한 질문 1~2개)`;

export async function POST(req) {
  try {
    const { room, topic, messages } = await req.json();
    if (!Array.isArray(messages) || !messages.length) return Response.json({ error: '정리할 글이 없어요.' }, { status: 400 });
    if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: 'AI 열쇠(키)가 아직 등록되지 않았어요.' }, { status: 500 });
    const lines = messages.slice(-400).map(m =>
      `${m.at} / ${String(m.name).slice(0, 20)} / ${m.kind === 'voice' ? '(녹음을 올림)' : m.kind === 'photo' ? '(사진을 올림)' : String(m.text || '').slice(0, 1000)}`).join('\n');

    const ask = async () => {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({
          model: 'claude-sonnet-5', max_tokens: 2000, thinking: { type: 'disabled' },
          messages: [{ role: 'user', content: PROMPT(room, topic, lines) }],
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error?.message || `AI 오류 ${r.status}`);
      return (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('').trim();
    };
    let text = await ask();
    if (!text.includes('■')) text = await ask();   // 형식을 안 지키면 한 번 더
    return Response.json({ text });
  } catch (e) {
    return Response.json({ error: e.message || '오류' }, { status: 500 });
  }
}
