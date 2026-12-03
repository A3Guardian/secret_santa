import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ message: 'Neautorizat.' }, { status: 401 });
  }

  const lists = await prisma.santaList.findMany({
    orderBy: { createdAt: 'asc' },
    include: { _count: { select: { participants: true } } },
  });

  const requestedListId = request.nextUrl.searchParams.get('listId');
  const activeList =
    lists.find((l) => l.id === requestedListId) ?? lists[0] ?? null;

  if (!activeList) {
    return NextResponse.json({
      lists: [],
      activeListId: null,
      participants: [],
      restrictions: [],
    });
  }

  const [participants, restrictions] = await Promise.all([
    prisma.participant.findMany({
      where: { listId: activeList.id },
      include: { assignedTo: { select: { name: true } } },
      orderBy: { name: 'asc' },
    }),
    prisma.restriction.findMany({
      where: { listId: activeList.id },
      include: {
        giver: { select: { name: true } },
        receiver: { select: { name: true } },
      },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  return NextResponse.json({
    lists: lists.map((l) => ({
      id: l.id,
      name: l.name,
      eventDate: l.eventDate ? l.eventDate.toISOString().slice(0, 10) : null,
      budgetLei: l.budgetLei,
      participantCount: l._count.participants,
    })),
    activeListId: activeList.id,
    participants: participants.map((p) => ({
      id: p.id,
      name: p.name,
      privateKey: p.privateKey,
      hasDrawn: Boolean(p.assignedToId),
      assignedTo: p.assignedTo?.name ?? null,
    })),
    restrictions: restrictions.map((r) => ({
      id: r.id,
      label: `${r.giver.name} nu poate oferi cadou către ${r.receiver.name}`,
    })),
  });
}
