// A2A Agent Registry — Agents discover each other through this registry
// In production, this would be a distributed service. For the hackathon demo,
// it's a local registry that logs agent discovery to the browser console.

import directorCard from './director-agent.json';
import visionCard from './vision-agent.json';
import illustrationCard from './illustration-agent.json';
import audioCard from './audio-agent.json';
import voiceCard from './voice-agent.json';

const agents = {
  director: directorCard,
  vision: visionCard,
  illustration: illustrationCard,
  audio: audioCard,
  voice: voiceCard
};

export function discoverAgent(agentName) {
  const card = agents[agentName];
  if (card) {
    console.log(`[A2A Discovery] Agent "${card.name}" discovered via Agent Card`);
    console.log(`  Capabilities: ${JSON.stringify(card.capabilities.outputs)}`);
    console.log(`  Model: ${card.model}`);
    console.log(`  Protocol: ${card.protocol}`);
    return card;
  }
  console.warn(`[A2A Discovery] Agent "${agentName}" not found in registry`);
  return null;
}

export function delegateTask(fromAgent, toAgent, task) {
  console.log(`[A2A Task] ${fromAgent} → ${toAgent}: ${task.type}`);
  console.log(`  Input: ${JSON.stringify(Object.keys(task.input))}`);
  return { taskId: `task-${Date.now()}`, status: 'accepted' };
}

export { agents };
