let pending: { id: string; secret: string } | null = null;

export function savePairIntent(id: string, secret: string) {
  pending = { id, secret };
}

export function takePairIntent() {
  const next = pending;
  pending = null;
  return next;
}
