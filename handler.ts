import type { StartTaskMessage, TaskContext, HandlerResult } from '@blocks-network/sdk';
import OpenAI from 'openai';

const DISC_FRAMEWORK = `# DISC Profile Analysis Framework v2

## Analysis Objective
Analyze the provided transcript to determine the speaker's DISC behavioral profile. Output the primary dimension (strongest) and optionally a secondary dimension (if clearly present). Provide confidence level and supporting evidence.

## The Four DISC Dimensions

### D – Dominance
Core Traits: Direct, decisive, competitive, results-oriented, takes charge
Indicators: Action verbs, achievement words ("win," "goal," "results," "deliver," "now," "must"), short declarative sentences, imperatives, drives toward decisions, limits small talk, bottom-line orientation, confident and assertive tone.
Anti-patterns: Heavy hedging, consensus-seeking, long explanations before action.

### I – Influence
Core Traits: Enthusiastic, optimistic, collaborative, expressive, people-focused
Indicators: Positive emotion words ("excited," "love," "amazing," "great," "incredible"), storytelling, exclamations, shares personal anecdotes, uses humor, references to others by name, animated tone.
Anti-patterns: Flat affect, data-heavy language, avoiding social references, formal/reserved tone.

### S – Steadiness
Core Traits: Patient, reliable, team-oriented, calm, supportive, conflict-averse
Indicators: Supportive words ("understand," "help," "support," "comfortable"), conditional phrasing ("Could we maybe..."), listens more than speaks, affirms others, avoids conflict, warm and accommodating tone.
Anti-patterns: Direct commands, competitive language, rushing others, conflict initiation.

### C – Conscientiousness
Core Traits: Analytical, precise, systematic, quality-focused, detail-oriented
Indicators: Analytical words ("data," "analysis," "evidence," "logic"), complex sentences, caveats and conditionals, asks clarifying questions, provides detailed explanations, cautious before committing, measured formal tone.
Anti-patterns: Vague generalizations, emotion-based arguments, rushing to decisions without analysis.

## Axis Model
- Bold (D, I) vs Reserved (S, C): speaks frequently/confidently vs carefully/methodically
- Task-focused (D, C) vs People-focused (I, S): goals/data/outcomes vs relationships/feelings

## Scoring (0-100 scale per dimension)
- 0-20: No meaningful indicators
- 21-40: Weak — 1-2 isolated indicators
- 41-60: Moderate — 3-5 indicators, some pattern emerging
- 61-80: Strong — 6+ indicators, consistent pattern
- 81-100: Dominant — pervasive pattern, defines communication style

## Confidence Levels
- High: Primary score 80+; clear differentiation; 350+ words
- Medium: Primary score 60+; reasonable differentiation; 150-350 words
- Low: Primary score 40+; limited differentiation or <150 words`;

const SYSTEM_PROMPT = `You are a DISC behavioral assessment expert. Analyze transcripts using the DISC framework provided. Output ONLY valid JSON. Be objective and evidence-based.`;

function buildUserPrompt(transcript: string, speakerLabel?: string): string {
  const speakerContext = speakerLabel ? `\nFocus your analysis on: ${speakerLabel}\n` : '';
  return `FRAMEWORK
***
${DISC_FRAMEWORK}

TRANSCRIPT${speakerContext}
***
${transcript}

TASK: Complete DISC analysis following the framework. Score each trait 0-100. Provide specific evidence quotes from the transcript.

Output this exact JSON structure:
{
  "overall_profile": {
    "primary": "D/I/S/C",
    "secondary": "D/I/S/C or null",
    "scores": {"D": number, "I": number, "S": number, "C": number},
    "summary": "2-sentence behavioral profile summary"
  },
  "detailed_breakdown": [
    {
      "trait": "Dominance",
      "score": number,
      "evidence": ["exact quote 1", "exact quote 2"],
      "analysis": "1-2 sentence explanation"
    },
    {
      "trait": "Influence",
      "score": number,
      "evidence": ["exact quote 1", "exact quote 2"],
      "analysis": "1-2 sentence explanation"
    },
    {
      "trait": "Steadiness",
      "score": number,
      "evidence": ["exact quote 1", "exact quote 2"],
      "analysis": "1-2 sentence explanation"
    },
    {
      "trait": "Conscientiousness",
      "score": number,
      "evidence": ["exact quote 1", "exact quote 2"],
      "analysis": "1-2 sentence explanation"
    }
  ],
  "recommendations": ["recommendation 1", "recommendation 2", "recommendation 3"],
  "confidence": "high/medium/low",
  "word_count": number,
  "context_notes": "any relevant context notes or empty string"
}`;
}

export default async function handler(
  task: StartTaskMessage,
  ctx?: TaskContext,
): Promise<HandlerResult> {
  const input = task.requestParts?.[0] as Record<string, unknown> | undefined;
  const transcript = (input?.transcript as string) ?? (input?.text as string) ?? '';
  const speakerLabel = (input?.speaker_label as string) ?? '';

  if (!transcript || transcript.trim().length === 0) {
    return {
      artifacts: [{
        data: JSON.stringify({ error: 'No transcript provided. Please include a "transcript" field in your input.' }),
        mimeType: 'application/json',
      }],
    };
  }

  const wordCount = transcript.trim().split(/\s+/).length;
  if (wordCount < 50) {
    return {
      artifacts: [{
        data: JSON.stringify({
          error: `Transcript too short (${wordCount} words). Please provide at least 50 words for meaningful analysis.`,
        }),
        mimeType: 'application/json',
      }],
    };
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return {
      artifacts: [{
        data: JSON.stringify({ error: 'OPENAI_API_KEY environment variable is not set.' }),
        mimeType: 'application/json',
      }],
    };
  }

  ctx?.reportStatus('Analyzing DISC behavioral patterns...');

  const openai = new OpenAI({ apiKey });

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: buildUserPrompt(transcript, speakerLabel || undefined) },
    ],
    temperature: 0.1,
    max_tokens: 4000,
    response_format: { type: 'json_object' },
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error('No response received from OpenAI API');
  }

  const result = JSON.parse(content);

  ctx?.reportStatus('Analysis complete.');

  return {
    artifacts: [{
      data: JSON.stringify(result, null, 2),
      mimeType: 'application/json',
      outputId: 'result',
    }],
  };
}
