import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ message: 'Neautorizat.' }, { status: 401 });
  }

  const [participants, restrictions] = await Promise.all([
    prisma.participant.findMany({
      include: { assignedTo: { select: { name: true } } },
      orderBy: { name: 'asc' },
    }),
    prisma.restriction.findMany({
      include: {
        giver: { select: { name: true } },
        receiver: { select: { name: true } },
      },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  return NextResponse.json({
    participants: participants.map((p) => ({
      id: p.id,
      name: p.name,
      privateKey: p.privateKey,
      hasDrawn: Boolean(p.assignedToId),
      assignedTo: p.assignedTo?.name ?? null,
    })),
    restrictions: restrictions.map((r) => ({
      id: r.id,
      label: `${r.giver.name} nu poate oferi cadou lui ${r.receiver.name}`,
    })),
  });
}
