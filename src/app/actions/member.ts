'use server';

import { drawForParticipant } from '@/lib/draw';
import { prisma } from '@/lib/prisma';

async function memberPayload(privateKey: string) {
  const participant = await prisma.participant.findUnique({
    where: { privateKey: privateKey.toUpperCase().trim() },
    include: {
      assignedTo: { select: { name: true } },
      list: { select: { id: true, name: true, eventDate: true, budgetLei: true } },
    },
  });

  if (!participant) {
    return null;
  }

  const [participants, restrictions] = await Promise.all([
    prisma.participant.findMany({
      where: { listId: participant.listId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.restriction.findMany({
      where: { listId: participant.listId },
      include: {
        giver: { select: { name: true } },
        receiver: { select: { name: true } },
      },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  return {
    me: {
      id: participant.id,
      name: participant.name,
      hasDrawn: Boolean(participant.assignedToId),
      assignedTo: participant.assignedTo?.name ?? null,
    },
    list: {
      id: participant.list.id,
      name: participant.list.name,
      eventDate: participant.list.eventDate
        ? participant.list.eventDate.toISOString().slice(0, 10)
        : null,
      budgetLei: participant.list.budgetLei,
    },
    participants,
    restrictions: restrictions.map((r) => ({
      id: r.id,
      giver: r.giver.name,
      receiver: r.receiver.name,
    })),
  };
}

export async function enterWithKey(formData: FormData) {
  const privateKey = String(formData.get('privateKey') || '');
  const data = await memberPayload(privateKey);

  if (!data) {
    return { ok: false as const, message: 'Cheie invalidă. Verifică și încearcă din nou.' };
  }

  return { ok: true as const, data, privateKey: privateKey.toUpperCase().trim() };
}

export async function drawWithKey(privateKey: string) {
  const participant = await prisma.participant.findUnique({
    where: { privateKey: privateKey.toUpperCase().trim() },
  });

  if (!participant) {
    return { ok: false as const, message: 'Cheie invalidă. Verifică și încearcă din nou.' };
  }

  try {
    const receiver = await drawForParticipant(participant.id);
    const data = await memberPayload(privateKey);
    return {
      ok: true as const,
      message: 'Extracție reușită!',
      drawn: { id: receiver.id, name: receiver.name },
      data: data!,
    };
  } catch (error) {
    return {
      ok: false as const,
      message: error instanceof Error ? error.message : 'A apărut o eroare.',
    };
  }
}
