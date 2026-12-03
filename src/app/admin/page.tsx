import { Suspense } from 'react';
import AdminClient from '@/components/AdminClient';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

async function AdminContent() {
  const session = await getAdminSession();

  if (!session) {
    return (
      <AdminClient
        initialAuthenticated={false}
        initialLists={[]}
        initialActiveListId={null}
        initialParticipants={[]}
        initialRestrictions={[]}
      />
    );
  }

  const lists = await prisma.santaList.findMany({
    orderBy: { createdAt: 'asc' },
    include: { _count: { select: { participants: true } } },
  });

  const activeList = lists[0] ?? null;

  if (!activeList) {
    return (
      <AdminClient
        initialAuthenticated
        initialLists={[]}
        initialActiveListId={null}
        initialParticipants={[]}
        initialRestrictions={[]}
      />
    );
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

  return (
    <AdminClient
      initialAuthenticated
      initialLists={lists.map((l) => ({
        id: l.id,
        name: l.name,
        eventDate: l.eventDate ? l.eventDate.toISOString().slice(0, 10) : null,
        budgetLei: l.budgetLei,
        participantCount: l._count.participants,
      }))}
      initialActiveListId={activeList.id}
      initialParticipants={participants.map((p) => ({
        id: p.id,
        name: p.name,
        privateKey: p.privateKey,
        hasDrawn: Boolean(p.assignedToId),
        assignedTo: p.assignedTo?.name ?? null,
      }))}
      initialRestrictions={restrictions.map((r) => ({
        id: r.id,
        label: `${r.giver.name} nu poate oferi cadou către ${r.receiver.name}`,
      }))}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<section className="admin-shell">Se încarcă...</section>}>
      <AdminContent />
    </Suspense>
  );
}
