import 'dotenv/config';
import { TaskClient, decodeInlineArtifact } from '@blocks-network/sdk';
import type { ProgressEvent, ArtifactEvent, TerminalEvent } from '@blocks-network/sdk';

/**
 * Trigger a task on the disc_analysis_agent_k3m9 agent and print the result.
 * Usage: npx tsx trigger.ts
 */
async function main() {
  const client = await TaskClient.create({
    billingMode: 'free',
    apiKey: process.env.BLOCKS_API_KEY!,
  });

  const sampleTranscript = `Let's get started. We need to wrap this up in the next 30 minutes.
Here's the bottom line — we're behind schedule and we need to catch up fast.
I've already made the decision to move forward with option A. No excuses.
If there are blockers, escalate them to me immediately and I'll handle it.
What's the status on the deliverables? I need numbers, not excuses.
We execute now. The team knows what to do, they just need to do it.
I don't want to hear about problems, I want solutions. Let's move.`;

  const session = await client.sendMessage({
    agentName: 'disc_analysis_agent_k3m9',
    requestParts: [{ partId: 'request', text: JSON.stringify({ transcript: sampleTranscript, speaker_label: 'Speaker 1' }) }],
  });

  console.log('Task created:', session.taskId);

  session.onProgress((event: ProgressEvent) => {
    console.log('[progress]', event.message ?? event.progress ?? '');
  });
  session.onArtifact(async (event: ArtifactEvent) => {
    const ref = event.artifactRef;
    if (ref.kind === 'inline' && ref.data) {
      const bytes = decodeInlineArtifact(ref);
      console.log('[artifact]', new TextDecoder().decode(bytes));
    } else {
      const downloaded = await session.downloadArtifact(ref);
      console.log('[artifact]', new TextDecoder().decode(downloaded.data));
    }
  });
  session.onTerminal((_event: TerminalEvent) => {
    console.log('[done] Task complete');
    session.close();
    client.destroy();
    process.exit(0);
  });
}

main().catch(console.error);
