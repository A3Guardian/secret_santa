import { prisma } from './prisma';

export async function generatePrivateKey(): Promise<string> {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  for (let attempt = 0; attempt < 20; attempt += 1) {
    let key = '';
    for (let i = 0; i < 8; i += 1) {
      key += alphabet[Math.floor(Math.random() * alphabet.length)];
    }

    const exists = await prisma.participant.findUnique({
      where: { privateKey: key },
      select: { id: true },
    });

    if (!exists) {
      return key;
    }
  }

  throw new Error('Nu am putut genera o cheie unică.');
}
