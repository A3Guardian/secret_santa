export type MatchPerson = { id: string; name: string };
export type MatchRestriction = { giverId: string; receiverId: string };

export function buildAdjacency(
  people: MatchPerson[],
  restrictions: MatchRestriction[],
): Map<string, string[]> {
  const blocked = new Map<string, Set<string>>();
  for (const restriction of restrictions) {
    const set = blocked.get(restriction.giverId) ?? new Set<string>();
    set.add(restriction.receiverId);
    blocked.set(restriction.giverId, set);
  }

  const ids = people.map((person) => person.id);
  const adjacency = new Map<string, string[]>();
  for (const giverId of ids) {
    const blockedForGiver = blocked.get(giverId) ?? new Set<string>();
    adjacency.set(
      giverId,
      ids.filter((receiverId) => receiverId !== giverId && !blockedForGiver.has(receiverId)),
    );
  }
  return adjacency;
}

function findAugmentingPath(
  giverId: string,
  adjacency: Map<string, string[]>,
  allowedReceivers: Set<string>,
  receiverToGiver: Map<string, string>,
  seen: Set<string>,
): boolean {
  for (const receiverId of adjacency.get(giverId) ?? []) {
    if (!allowedReceivers.has(receiverId) || seen.has(receiverId)) continue;
    seen.add(receiverId);

    const currentGiver = receiverToGiver.get(receiverId);
    if (
      currentGiver === undefined ||
      findAugmentingPath(currentGiver, adjacency, allowedReceivers, receiverToGiver, seen)
    ) {
      receiverToGiver.set(receiverId, giverId);
      return true;
    }
  }
  return false;
}

/** Perfect matching for the given pending givers onto the free receiver pool. */
export function findPerfectMatching(
  pendingGiverIds: string[],
  freeReceiverIds: string[],
  adjacency: Map<string, string[]>,
): Map<string, string> | null {
  const allowedReceivers = new Set(freeReceiverIds);
  const receiverToGiver = new Map<string, string>();

  for (const giverId of pendingGiverIds) {
    if (
      !findAugmentingPath(giverId, adjacency, allowedReceivers, receiverToGiver, new Set())
    ) {
      return null;
    }
  }

  const matching = new Map<string, string>();
  for (const [receiverId, giverId] of receiverToGiver) {
    matching.set(giverId, receiverId);
  }
  return matching;
}

export function assignmentsAreValid(
  adjacency: Map<string, string[]>,
  assignments: Map<string, string>,
): boolean {
  const receivers = new Set<string>();
  for (const [giverId, receiverId] of assignments) {
    if (!(adjacency.get(giverId) ?? []).includes(receiverId)) {
      return false;
    }
    if (receivers.has(receiverId)) {
      return false;
    }
    receivers.add(receiverId);
  }
  return true;
}

export function canCompleteAssignments(
  people: MatchPerson[],
  adjacency: Map<string, string[]>,
  assignments: Map<string, string>,
): boolean {
  if (!assignmentsAreValid(adjacency, assignments)) {
    return false;
  }

  const pendingGiverIds = people
    .map((person) => person.id)
    .filter((id) => !assignments.has(id));
  const takenReceivers = new Set(assignments.values());
  const freeReceiverIds = people
    .map((person) => person.id)
    .filter((id) => !takenReceivers.has(id));

  return findPerfectMatching(pendingGiverIds, freeReceiverIds, adjacency) !== null;
}

export function hasCompleteSolution(
  people: MatchPerson[],
  restrictions: MatchRestriction[],
): boolean {
  if (people.length < 2) {
    return false;
  }
  const adjacency = buildAdjacency(people, restrictions);
  return canCompleteAssignments(people, adjacency, new Map());
}

/** Receivers that keep a completable Secret Santa for everyone still undrawn. */
export function safeReceiverIdsForGiver(
  giverId: string,
  people: MatchPerson[],
  restrictions: MatchRestriction[],
  assignments: Map<string, string>,
): string[] {
  if (assignments.has(giverId)) {
    return [];
  }

  const adjacency = buildAdjacency(people, restrictions);
  if (!canCompleteAssignments(people, adjacency, assignments)) {
    return [];
  }

  const takenReceivers = new Set(assignments.values());
  const candidates = (adjacency.get(giverId) ?? []).filter(
    (receiverId) => !takenReceivers.has(receiverId),
  );

  return candidates.filter((receiverId) => {
    const next = new Map(assignments);
    next.set(giverId, receiverId);
    return canCompleteAssignments(people, adjacency, next);
  });
}

export type DrawFeasibility = {
  ok: boolean;
  participantCount: number;
  restrictionCount: number;
  drawnCount: number;
  configOk: boolean;
  progressOk: boolean;
  peopleWithNoOptions: { id: string; name: string }[];
  stuckIfDrawingNow: { id: string; name: string }[];
  messages: string[];
};

export function analyzeDrawFeasibility(
  people: MatchPerson[],
  restrictions: MatchRestriction[],
  assignments: Map<string, string>,
): DrawFeasibility {
  const messages: string[] = [];
  const participantCount = people.length;
  const restrictionCount = restrictions.length;
  const drawnCount = assignments.size;

  if (participantCount < 2) {
    messages.push('Ai nevoie de cel puțin 2 participanți pentru o extracție validă.');
    return {
      ok: false,
      participantCount,
      restrictionCount,
      drawnCount,
      configOk: false,
      progressOk: false,
      peopleWithNoOptions: people.map((person) => ({ id: person.id, name: person.name })),
      stuckIfDrawingNow: [],
      messages,
    };
  }

  const adjacency = buildAdjacency(people, restrictions);
  const peopleWithNoOptions = people
    .filter((person) => (adjacency.get(person.id) ?? []).length === 0)
    .map((person) => ({ id: person.id, name: person.name }));

  const configOk = canCompleteAssignments(people, adjacency, new Map());
  if (!configOk) {
    messages.push(
      'Restricțiile actuale fac imposibilă o extracție în care fiecare oferă cadou cuiva și fiecare primește exact un cadou.',
    );
    if (peopleWithNoOptions.length > 0) {
      messages.push(
        `Fără nicio opțiune: ${peopleWithNoOptions.map((person) => person.name).join(', ')}.`,
      );
    }
  } else {
    messages.push('Configurația (participanți + restricții) permite o soluție completă.');
  }

  const progressOk = canCompleteAssignments(people, adjacency, assignments);
  if (drawnCount === 0) {
    // same as config
  } else if (progressOk) {
    messages.push('Extracțiile deja făcute pot fi finalizate fără impas.');
  } else {
    messages.push(
      'Extracțiile curente au ajuns într-un impas. Resetează unele extracții sau pe toate, apoi încearcă din nou.',
    );
  }

  const stuckIfDrawingNow = people
    .filter((person) => !assignments.has(person.id))
    .filter(
      (person) =>
        safeReceiverIdsForGiver(person.id, people, restrictions, assignments).length === 0,
    )
    .map((person) => ({ id: person.id, name: person.name }));

  if (configOk && progressOk && stuckIfDrawingNow.length > 0) {
    // Should be rare: progressOk means someone can still complete, so undrawn people
    // should have at least one safe path in aggregate. An individual may still have
    // zero options if restrictions + taken receivers wipe them out while others remain.
    messages.push(
      `Atenție, fără opțiuni sigure acum: ${stuckIfDrawingNow.map((person) => person.name).join(', ')}.`,
    );
  }

  const ok = configOk && progressOk && peopleWithNoOptions.length === 0;
  if (ok) {
    messages.push('Totul este în regulă pentru Secret Santa pe această listă.');
  }

  return {
    ok,
    participantCount,
    restrictionCount,
    drawnCount,
    configOk,
    progressOk,
    peopleWithNoOptions,
    stuckIfDrawingNow,
    messages,
  };
}
