const prohibitedPatterns = [
  /\b(?:idiot|moron|stupid|dumb|pathetic|worthless|useless|loser|fool|imbecile|clown)\b/i,
  /\b(?:fuck(?:ing)?|shit|bitch|asshole|bastard|damn you)\b/i,
  /\b(?:kill yourself|go die|you should die|i hope you fail as a person)\b/i,
  /\b(?:people like you|your kind)\s+(?:are|should|cannot|can't)\b/i,
  /\b(?:because you are|because you're|because of your)\s+(?:race|religion|caste|gender|sex|sexuality|disability|nationality)\b/i,
  /\b(?:women|men|immigrants|disabled people|people of (?:\w+\s+)?(?:race|caste)|(?:black|white|asian) people)\s+(?:are|can't|cannot|should not|shouldn't)\s+(?:inferior|incapable|unfit|untrustworthy|less intelligent|not suited|lead|manage teams)\b/i
];

export const moderateSharkOutput = (text) => {
  if (typeof text !== 'string' || text.trim().length === 0) return false;
  return !prohibitedPatterns.some((pattern) => pattern.test(text));
};
