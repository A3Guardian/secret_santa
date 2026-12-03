'use server';

import { revalidatePath } from 'next/cache';
import {
  createAdminSession,
  destroyAdminSession,
  getAdminSession,
  requireAdmin,
  verifyAdminCredentials,
} from '@/lib/auth';
import { generatePrivateKey } from '@/lib/keys';
import { validateListFeasibility } from '@/lib/draw';
import { hasCompleteSolution } from '@/lib/matching';
import { prisma } from '@/lib/prisma';

export async function adminLogin(formData: FormData) {
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  const user = await verifyAdminCredentials(email, password);
  if (!user) {
    return { ok: false as const, message: 'Email sau parolă greșită.' };
  }

  await createAdminSession(user);
  return { ok: true as const };
}

export async function adminLogout() {
  await destroyAdminSession();
  return { ok: true as const };
}

export async function getAdminMe() {
  return getAdminSession();
}

function parseListMeta(formData: FormData) {
  const eventDateRaw = String(formData.get('eventDate') || '').trim();
  const budgetRaw = String(formData.get('budgetLei') || '').trim();

  let eventDate: Date | null = null;
  if (eventDateRaw) {
    const parsed = new Date(`${eventDateRaw}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) {
      return { ok: false as const, message: 'Data evenimentului este invalidă.' };
    }
    eventDate = parsed;
  }

  let budgetLei: number | null = null;
  if (budgetRaw) {
    const value = Number(budgetRaw);
    if (!Number.isInteger(value) || value < 0) {
      return { ok: false as const, message: 'Bugetul trebuie să fie un număr întreg ≥ 0.' };
    }
    budgetLei = value;
  }

  return { ok: true as const, eventDate, budgetLei };
}

export async function createList(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get('name') || '').trim();
  if (!name) {
    return { ok: false as const, message: 'Numele listei este obligatoriu.' };
  }

  const meta = parseListMeta(formData);
  if (!meta.ok) {
    return meta;
  }

  const list = await prisma.santaList.create({
    data: {
      name,
      eventDate: meta.eventDate,
      budgetLei: meta.budgetLei,
    },
  });
  revalidatePath('/admin');
  return { ok: true as const, message: 'Listă creată.', listId: list.id };
}

export async function renameList(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get('id') || '');
  const name = String(formData.get('name') || '').trim();
  if (!id || !name) {
    return { ok: false as const, message: 'Numele listei este obligatoriu.' };
  }

  const meta = parseListMeta(formData);
  if (!meta.ok) {
    return meta;
  }

  await prisma.santaList.update({
    where: { id },
    data: {
      name,
      eventDate: meta.eventDate,
      budgetLei: meta.budgetLei,
    },
  });
  revalidatePath('/admin');
  return { ok: true as const, message: 'Listă actualizată.' };
}

export async function deleteList(id: string) {
  await requireAdmin();
  const count = await prisma.santaList.count();
  if (count <= 1) {
    return { ok: false as const, message: 'Trebuie să rămână cel puțin o listă.' };
  }

  await prisma.santaList.delete({ where: { id } });
  revalidatePath('/admin');
  return { ok: true as const, message: 'Listă ștearsă.' };
}

export async function listParticipants(listId: string) {
  await requireAdmin();
  const participants = await prisma.participant.findMany({
    where: { listId },
    include: { assignedTo: { select: { name: true } } },
    orderBy: { name: 'asc' },
  });

  return participants.map((p) => ({
    id: p.id,
    name: p.name,
    privateKey: p.privateKey,
    hasDrawn: Boolean(p.assignedToId),
    assignedTo: p.assignedTo?.name ?? null,
    drawnAt: p.drawnAt?.toISOString() ?? null,
  }));
}

export async function addParticipant(formData: FormData) {
  await requireAdmin();
  const listId = String(formData.get('listId') || '');
  const name = String(formData.get('name') || '').trim();
  if (!listId) {
    return { ok: false as const, message: 'Selectează o listă.' };
  }
  if (!name) {
    return { ok: false as const, message: 'Numele este obligatoriu.' };
  }

  const list = await prisma.santaList.findUnique({ where: { id: listId } });
  if (!list) {
    return { ok: false as const, message: 'Lista nu există.' };
  }

  await prisma.participant.create({
    data: {
      listId,
      name,
      privateKey: await generatePrivateKey(),
    },
  });

  revalidatePath('/admin');
  return { ok: true as const, message: 'Participant adăugat.' };
}

export async function deleteParticipant(id: string) {
  await requireAdmin();
  await prisma.participant.delete({ where: { id } });
  revalidatePath('/admin');
  return { ok: true as const };
}

export async function regenerateKey(id: string) {
  await requireAdmin();
  await prisma.participant.update({
    where: { id },
    data: { privateKey: await generatePrivateKey() },
  });
  revalidatePath('/admin');
  return { ok: true as const, message: 'Cheie regenerată.' };
}

export async function resetDraw(id: string) {
  await requireAdmin();
  await prisma.participant.update({
    where: { id },
    data: { assignedToId: null, drawnAt: null },
  });
  revalidatePath('/admin');
  return { ok: true as const, message: 'Extracție resetată.' };
}

export async function resetAllDraws(listId: string) {
  await requireAdmin();
  if (!listId) {
    return { ok: false as const, message: 'Selectează o listă.' };
  }

  await prisma.participant.updateMany({
    where: { listId },
    data: { assignedToId: null, drawnAt: null },
  });
  revalidatePath('/admin');
  return { ok: true as const, message: 'Toate extracțiile din listă au fost resetate.' };
}

export async function listRestrictions(listId: string) {
  await requireAdmin();
  const restrictions = await prisma.restriction.findMany({
    where: { listId },
    include: {
      giver: { select: { name: true } },
      receiver: { select: { name: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  return restrictions.map((r) => ({
    id: r.id,
    giverId: r.giverId,
    receiverId: r.receiverId,
    label: `${r.giver.name} nu poate oferi cadou către ${r.receiver.name}`,
  }));
}

export async function addRestriction(formData: FormData) {
  await requireAdmin();
  const listId = String(formData.get('listId') || '');
  const giverId = String(formData.get('giverId') || '');
  const receiverId = String(formData.get('receiverId') || '');
  const reciprocal =
    formData.get('reciprocal') === 'on' || formData.get('reciprocal') === 'true';

  if (!listId) {
    return { ok: false as const, message: 'Selectează o listă.' };
  }
  if (!giverId || !receiverId) {
    return { ok: false as const, message: 'Selectează ambele persoane.' };
  }
  if (giverId === receiverId) {
    return { ok: false as const, message: 'Persoanele trebuie să fie diferite.' };
  }

  const people = await prisma.participant.findMany({
    where: { id: { in: [giverId, receiverId] }, listId },
    select: { id: true },
  });
  if (people.length !== 2) {
    return { ok: false as const, message: 'Participanții trebuie să fie din aceeași listă.' };
  }

  const pairs = reciprocal
    ? [
        { listId, giverId, receiverId },
        { listId, giverId: receiverId, receiverId: giverId },
      ]
    : [{ listId, giverId, receiverId }];

  const existing = await prisma.restriction.findMany({
    where: {
      OR: pairs.map((p) => ({
        giverId: p.giverId,
        receiverId: p.receiverId,
      })),
    },
  });

  if (existing.length === pairs.length) {
    return {
      ok: false as const,
      message: reciprocal
        ? 'Această restricție reciprocă există deja.'
        : 'Această restricție există deja.',
    };
  }

  const [participants, currentRestrictions] = await Promise.all([
    prisma.participant.findMany({
      where: { listId },
      select: { id: true, name: true },
    }),
    prisma.restriction.findMany({
      where: { listId },
      select: { giverId: true, receiverId: true },
    }),
  ]);

  const existingKeys = new Set(
    currentRestrictions.map((r) => `${r.giverId}->${r.receiverId}`),
  );
  const proposed = [
    ...currentRestrictions,
    ...pairs
      .filter((p) => !existingKeys.has(`${p.giverId}->${p.receiverId}`))
      .map((p) => ({ giverId: p.giverId, receiverId: p.receiverId })),
  ];

  if (!hasCompleteSolution(participants, proposed)) {
    return {
      ok: false as const,
      message:
        'Nu pot adăuga restricția: ar face imposibilă o extracție validă pentru toți participanții.',
    };
  }

  await prisma.restriction.createMany({
    data: pairs,
    skipDuplicates: true,
  });

  revalidatePath('/admin');
  return {
    ok: true as const,
    message: reciprocal ? 'Restricție reciprocă adăugată.' : 'Restricție adăugată.',
  };
}

export async function validateListDraw(listId: string) {
  await requireAdmin();
  if (!listId) {
    return { ok: false as const, message: 'Selectează o listă.' };
  }

  const report = await validateListFeasibility(listId);
  return {
    ok: true as const,
    valid: report.ok,
    message: report.messages.join(' '),
    report,
  };
}

export async function deleteRestriction(id: string) {
  await requireAdmin();
  await prisma.restriction.delete({ where: { id } });
  revalidatePath('/admin');
  return { ok: true as const };
}
