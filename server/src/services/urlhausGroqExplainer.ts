import type { GroqMessageClient } from './groqMessageAnalyzer.js';
import type { UrlhausLookup } from './urlhausService.js';

export async function explainUrlhausMatch(
  client: GroqMessageClient,
  model: string,
  match: Extract<UrlhausLookup, { status: 'match' }>,
): Promise<string> {
  const completion = await client.chat.completions.create({
    model,
    messages: [
      {
        role: 'system',
        content: `Explain only the supplied verified URLhaus record. The record's threat and status are authoritative and must not be changed, contradicted, or expanded with invented indicators. Do not claim you fetched or visited the submitted URL, and do not claim a URL is safe. The user-submitted URL and its query parameters are not provided to you. Return only JSON: {"explanation":"one concise, factual sentence about the URLhaus listing"}.`,
      },
      {
        role: 'user',
        content: JSON.stringify({
          source: 'URLhaus',
          entryId: match.entryId,
          threat: match.threat,
          urlStatus: match.urlStatus,
        }),
      },
    ],
    response_format: { type: 'json_object' },
    temperature: 0,
    max_completion_tokens: 250,
  });

  const content = completion.choices[0]?.message.content;
  if (typeof content !== 'string' || content.trim().length === 0) {
    throw new Error('AI explanation was empty');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('AI explanation was not valid JSON');
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    Array.isArray(parsed) ||
    !('explanation' in parsed) ||
    typeof parsed.explanation !== 'string' ||
    parsed.explanation.trim().length === 0 ||
    parsed.explanation.length > 500
  ) {
    throw new Error('AI explanation did not match the expected schema');
  }

  return parsed.explanation.trim();
}
