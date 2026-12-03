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
        initialParticipants={[]}
        initialRestrictions={[]}
      />
    );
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

  return (
    <AdminClient
      initialAuthenticated
      initialParticipants={participants.map((p) => ({
        id: p.id,
        name: p.name,
        privateKey: p.privateKey,
        hasDrawn: Boolean(p.assignedToId),
        assignedTo: p.assignedTo?.name ?? null,
      }))}
      initialRestrictions={restrictions.map((r) => ({
        id: r.id,
        label: `${r.giver.name} nu poate oferi cadou lui ${r.receiver.name}`,
      }))}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<section className="panel">Se încarcă...</section>}>
      <AdminContent />
    </Suspense>
  );
}
