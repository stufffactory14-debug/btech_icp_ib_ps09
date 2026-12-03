const MAX_QUESTIONS_PER_SHARK = 3;
const DEFAULT_TOTAL_QNA_CAP = 15;
const FAIRNESS_WINDOW = 4;

const asCount = (value) => {
  const count = Number(value);
  return Number.isFinite(count) && count >= 0 ? count : 0;
};

const questionCountFor = (shark, pitchState) => {
  const sharkId = shark.key ?? shark.sharkId ?? shark.id;
  const counts = pitchState.questionsAskedByShark ?? pitchState.questionCounts;

  if (counts instanceof Map) return asCount(counts.get(sharkId));
  if (counts && Object.hasOwn(counts, sharkId)) return asCount(counts[sharkId]);

  return (pitchState.transcript ?? []).filter((turn) => {
    const speaker = turn.sharkId ?? turn.speaker;
    const isQuestion = turn.move === 'QUESTION' || turn.kind === 'QUESTION'
      || (turn.move === undefined && turn.kind === undefined);
    return speaker === sharkId && isQuestion;
  }).length;
};

const lastFounderAnswer = (pitchState) => {
  if (typeof pitchState.lastAnswer === 'string') return pitchState.lastAnswer;
  const transcript = pitchState.transcript ?? [];
  for (let index = transcript.length - 1; index >= 0; index -= 1) {
    const turn = transcript[index];
    if (turn.speaker === 'FOUNDER' || turn.role === 'FOUNDER' || turn.kind === 'ANSWER') {
      return turn.text ?? '';
    }
  }
  return '';
};

const countMatches = (text, values = []) => {
  const normalizedText = text.toLowerCase();
  return values.reduce((score, value) => {
    const term = String(value).trim().toLowerCase();
    if (!term) return score;
    return normalizedText.includes(term) ? score + 1 : score;
  }, 0);
};

const spokenRecentlyPenalty = (shark, pitchState) => {
  const sharkId = shark.key ?? shark.sharkId ?? shark.id;
  const recentTurns = (pitchState.transcript ?? []).slice(-FAIRNESS_WINDOW);
  const recentIndex = recentTurns.findLastIndex((turn) =>
    (turn.sharkId ?? turn.speaker) === sharkId
  );
  return recentIndex < 0 ? 0 : (FAIRNESS_WINDOW - recentIndex) * 2;
};

export const selectNextSpeaker = (sharks, pitchState) => {
  const configuredCap = pitchState.totalQnaCap ?? pitchState.qnaCap ?? pitchState.maxQuestions;
  const totalCap = configuredCap === undefined
    ? DEFAULT_TOTAL_QNA_CAP
    : asCount(configuredCap);
  const totalQuestions = asCount(pitchState.questionsAsked ?? pitchState.totalQuestionsAsked);

  if (totalQuestions >= totalCap) return null;

  const answer = lastFounderAnswer(pitchState).toLowerCase();
  const candidates = sharks
    .map((shark, index) => {
      if (questionCountFor(shark, pitchState) >= MAX_QUESTIONS_PER_SHARK) return null;

      const concerns = pitchState.concernsByShark?.[shark.key]
        ?? shark.privateEval?.concerns
        ?? [];
      const relevance = countMatches(answer, shark.sectors ?? []) * 3
        + countMatches(answer, concerns) * 2;

      return {
        shark,
        index,
        score: relevance - spokenRecentlyPenalty(shark, pitchState)
      };
    })
    .filter(Boolean);

  candidates.sort((left, right) => right.score - left.score || left.index - right.index);
  return candidates[0]?.shark ?? null;
};
