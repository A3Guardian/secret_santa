import type { PrismaClient } from '@prisma/client';
import {
  analyzeDrawFeasibility,
  buildAdjacency,
  canCompleteAssignments,
  safeReceiverIdsForGiver,
} from './matching';
import { prisma } from './prisma';

type DbClient = Pick<PrismaClient, 'participant' | 'restriction'>;

async function loadListMatchingState(listId: string, db: DbClient = prisma) {
  const [people, restrictions, drawn] = await Promise.all([
    db.participant.findMany({
      where: { listId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    db.restriction.findMany({
      where: { listId },
      select: { giverId: true, receiverId: true },
    }),
    db.participant.findMany({
      where: { listId, assignedToId: { not: null } },
      select: { id: true, assignedToId: true },
    }),
  ]);

  const assignments = new Map<string, string>();
  for (const person of drawn) {
    if (person.assignedToId) {
      assignments.set(person.id, person.assignedToId);
    }
  }

  return { people, restrictions, assignments };
}

export async function eligibleReceiverIds(giverId: string): Promise<string[]> {
  const giver = await prisma.participant.findUnique({
    where: { id: giverId },
    select: { id: true, listId: true },
  });
  if (!giver) {
    return [];
  }

  const { people, restrictions, assignments } = await loadListMatchingState(giver.listId);
  return safeReceiverIdsForGiver(giver.id, people, restrictions, assignments);
}

export async function validateListFeasibility(listId: string) {
  const { people, restrictions, assignments } = await loadListMatchingState(listId);
  return analyzeDrawFeasibility(people, restrictions, assignments);
}

export async function drawForParticipant(giverId: string) {
  return prisma.$transaction(async (tx) => {
    const giver = await tx.participant.findUnique({ where: { id: giverId } });
    if (!giver) {
      throw new Error('Participant inexistent.');
    }
    if (giver.assignedToId) {
      throw new Error('Ai extras deja pe cineva. Extracția nu poate fi refăcută.');
    }

    const { people, restrictions, assignments } = await loadListMatchingState(giver.listId, tx);
    const adjacency = buildAdjacency(people, restrictions);

    if (!canCompleteAssignments(people, adjacency, new Map())) {
      throw new Error(
        'Lista are restricții care fac imposibilă o extracție validă pentru toți. Contactează administratorul.',
      );
    }

    if (!canCompleteAssignments(people, adjacency, assignments)) {
      throw new Error(
        'Extracțiile actuale au ajuns într-un impas. Administratorul trebuie să reseteze unele extracții.',
      );
    }

    const safeIds = safeReceiverIdsForGiver(giver.id, people, restrictions, assignments);
    if (safeIds.length === 0) {
      throw new Error(
        'Nu mai există persoane disponibile pentru tine fără a bloca pe altcineva. Contactează administratorul.',
      );
    }

    const safeId = safeIds[Math.floor(Math.random() * safeIds.length)];
    const receiver = people.find((person) => person.id === safeId);
    if (!receiver) {
      throw new Error('Nu s-a putut alege o persoană. Încearcă din nou.');
    }

    await tx.participant.update({
      where: { id: giverId },
      data: {
        assignedToId: receiver.id,
        drawnAt: new Date(),
      },
    });

    return receiver;
  });
}
