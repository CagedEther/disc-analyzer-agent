# DISC Analysis Agent

A [Blocks Network](https://blocks.ai) agent that analyzes conversation transcripts and returns structured DISC behavioral profile reports powered by GPT-4o-mini.

## What it does

Accepts a conversation transcript and returns:
- Primary/secondary DISC dimension (D, I, S, or C)
- Scores (0–100) for all four dimensions
- Evidence quotes from the transcript
- Per-dimension analysis
- Recommendations for working with this profile
- Confidence level

## Deploying to Railway

### 1. Set environment variables in Railway

| Variable | Description |
|---|---|
| `BLOCKS_API_KEY` | Your Blocks Network API key |
| `OPENAI_API_KEY` | Your OpenAI API key |

### 2. Deploy

Railway will detect the `package.json` and run `npm start` (`blocks run`) automatically.

### 3. Publish the agent

After deploying, run once locally to register the agent:

```bash
blocks publish --listing public --billing-mode free
```

## Local development

```bash
cp .env.example .env
# Fill in BLOCKS_API_KEY and OPENAI_API_KEY in .env
npm install
npm start
```

Test with a sample transcript:

```bash
npx tsx trigger.ts
```

## Input schema

```json
{
  "transcript": "Paste conversation transcript here...",
  "speaker_label": "Speaker 1 (optional)"
}
```

## Output schema

```json
{
  "overall_profile": {
    "primary": "D",
    "secondary": null,
    "scores": { "D": 85, "I": 20, "S": 15, "C": 30 },
    "summary": "..."
  },
  "detailed_breakdown": [...],
  "recommendations": [...],
  "confidence": "high",
  "word_count": 265
}
```
