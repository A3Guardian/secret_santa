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

export async function listParticipants() {
  await requireAdmin();
  const participants = await prisma.participant.findMany({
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
  const name = String(formData.get('name') || '').trim();
  if (!name) {
    return { ok: false as const, message: 'Numele este obligatoriu.' };
  }

  await prisma.participant.create({
    data: {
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

export async function resetAllDraws() {
  await requireAdmin();
  await prisma.participant.updateMany({
    data: { assignedToId: null, drawnAt: null },
  });
  revalidatePath('/admin');
  return { ok: true as const, message: 'Toate extracțiile au fost resetate.' };
}

export async function listRestrictions() {
  await requireAdmin();
  const restrictions = await prisma.restriction.findMany({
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
    label: `${r.giver.name} nu poate oferi cadou lui ${r.receiver.name}`,
  }));
}

export async function addRestriction(formData: FormData) {
  await requireAdmin();
  const giverId = String(formData.get('giverId') || '');
  const receiverId = String(formData.get('receiverId') || '');

  if (!giverId || !receiverId) {
    return { ok: false as const, message: 'Selectează ambele persoane.' };
  }
  if (giverId === receiverId) {
    return { ok: false as const, message: 'Persoanele trebuie să fie diferite.' };
  }

  try {
    await prisma.restriction.create({
      data: { giverId, receiverId },
    });
  } catch {
    return { ok: false as const, message: 'Această restricție există deja.' };
  }

  revalidatePath('/admin');
  return { ok: true as const, message: 'Restricție adăugată.' };
}

export async function deleteRestriction(id: string) {
  await requireAdmin();
  await prisma.restriction.delete({ where: { id } });
  revalidatePath('/admin');
  return { ok: true as const };
}
