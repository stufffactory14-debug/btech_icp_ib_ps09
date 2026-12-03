const DEFAULT_TIMEOUT_MS = 30_000;

export const callConfiguredLlm = async (
  prompt,
  jsonSchema,
  { timeoutMs = DEFAULT_TIMEOUT_MS } = {}
) => {
  const apiKey = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL || 'gemini-2.5-flash';

  if (!apiKey) {
    throw new Error('AI_API_KEY is required to generate an AI response');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseJsonSchema: jsonSchema
          }
        }),
        signal: controller.signal
      }
    );

    if (!response.ok) {
      throw new Error(`AI provider request failed with HTTP ${response.status}`);
    }

    const result = await response.json();
    const text = result.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? '')
      .join('')
      .trim();

    if (!text) {
      throw new Error('AI provider returned an empty response');
    }

    return text;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(`AI provider request timed out after ${timeoutMs}ms`, { cause: error });
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
};
