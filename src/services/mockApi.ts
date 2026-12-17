import { Visit } from '../types/visit';

const receivedIds = new Set<string>();

export async function submitVisit(visit: Visit): Promise<{ success: true; visitId: string }> {
  await new Promise(resolve => setTimeout(resolve, 350));

  if (visit.id.endsWith('FAIL')) throw new Error('Simulated API failure');

  receivedIds.add(visit.id);
  return { success: true, visitId: visit.id };
}

export function hasReceivedVisit(id: string): boolean {
  return receivedIds.has(id);
}
