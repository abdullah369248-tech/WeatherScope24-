import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const DEFAULT_TEXT_MODEL = 'gemini-4-hydrogen';
const DEFAULT_TTS_MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts';

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 10 && key !== 'MY_GEMINI_API_KEY');
}

export function getGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
    throw new Error('GEMINI_API_KEY is not configured in server secrets.');
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function getGeminiConfigSummary() {
  return {
    geminiApiKeyConfigured: isGeminiConfigured(),
    geminiDefaultTextModel: DEFAULT_TEXT_MODEL,
    geminiTtsModel: DEFAULT_TTS_MODEL,
    freeTierFirstEnforced: true,
    paidModelsBlockedWithoutApproval: true,
  };
}

export async function synthesizeWeatherBriefing(
  region: string,
  verifiedItems: Array<{ title: string; publisher: string; location: string; eventTime: string; summary: string }>
): Promise<{ brief: string; modelUsed: string }> {
  const ai = getGeminiClient();
  const sourcePayload = JSON.stringify(verifiedItems.slice(0, 5), null, 2);

  const response = await ai.models.generateContent({
    model: DEFAULT_TEXT_MODEL,
    contents: `Analyze ONLY the verified meteorological bulletins below for region "${region}".
Do NOT invent any forecast, warning, casualty number, wind speed, or temperature not present in the input.
Produce a concise editorial newsroom briefing in natural American English (max 140 words) highlighting:
1. Verified active event(s) and issuing agency
2. Stated uncertainty or limitations
3. One responsible angle for a WeatherScope 24 Short or Long-Form report.

VERIFIED BULLETINS:
${sourcePayload}`,
    config: {
      systemInstruction:
        'You are the WeatherScope 24 editorial intelligence desk. Report strictly from provided meteorological bulletins. Separate confirmed observations from official forecasts and note uncertainties.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  return {
    brief: (response.text ?? '').trim() || 'No briefing text returned.',
    modelUsed: DEFAULT_TEXT_MODEL,
  };
}
