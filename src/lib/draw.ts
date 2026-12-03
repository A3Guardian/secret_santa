import { prisma } from './prisma';

export async function eligibleReceiverIds(giverId: string): Promise<string[]> {
  const giver = await prisma.participant.findUnique({
    where: { id: giverId },
    select: { id: true, listId: true },
  });
  if (!giver) {
    return [];
  }

  const [restricted, taken, all] = await Promise.all([
    prisma.restriction.findMany({
      where: { giverId, listId: giver.listId },
      select: { receiverId: true },
    }),
    prisma.participant.findMany({
      where: { listId: giver.listId, assignedToId: { not: null } },
      select: { assignedToId: true },
    }),
    prisma.participant.findMany({
      where: { listId: giver.listId },
      select: { id: true },
    }),
  ]);

  const blocked = new Set<string>([
    giverId,
    ...restricted.map((r) => r.receiverId),
    ...taken.map((t) => t.assignedToId!).filter(Boolean),
  ]);

  return all.map((p) => p.id).filter((id) => !blocked.has(id));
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

    const restricted = await tx.restriction.findMany({
      where: { giverId, listId: giver.listId },
      select: { receiverId: true },
    });
    const taken = await tx.participant.findMany({
      where: { listId: giver.listId, assignedToId: { not: null } },
      select: { assignedToId: true },
    });
    const candidates = await tx.participant.findMany({
      where: {
        listId: giver.listId,
        id: {
          notIn: [
            giverId,
            ...restricted.map((r) => r.receiverId),
            ...taken.map((t) => t.assignedToId!).filter(Boolean),
          ],
        },
      },
    });

    if (candidates.length === 0) {
      throw new Error(
        'Nu mai există persoane disponibile pentru tine (restricții sau deja alocate). Contactează administratorul.',
      );
    }

    const receiver = candidates[Math.floor(Math.random() * candidates.length)];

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
