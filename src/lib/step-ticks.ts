type Reader = Pick<Storage, 'getItem'>;
type Writer = Pick<Storage, 'setItem' | 'removeItem'>;

const keyFor = (recipeId: string) => `bakerlab:ticks:${recipeId}`;

/** 步骤内容的指纹（32 位 FNV-1a，16 进制）：步骤改过之后，旧的打勾就作废。 */
export function stepsFingerprint(steps: readonly string[]): string {
  let h = 0x811c9dc5;
  for (const ch of steps.join('\u0001')) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
}

export function loadTicks(storage: Reader | null, recipeId: string, fp: string): Set<number> {
  try {
    const raw = storage?.getItem(keyFor(recipeId));
    if (!raw) return new Set();
    const data = JSON.parse(raw) as { fp?: unknown; done?: unknown };
    if (data.fp !== fp || !Array.isArray(data.done)) return new Set();
    return new Set(data.done.filter((n): n is number => Number.isInteger(n) && n >= 0));
  } catch {
    return new Set();
  }
}

export function saveTicks(storage: Writer | null, recipeId: string, fp: string, ticks: ReadonlySet<number>): void {
  try {
    if (!storage) return;
    if (ticks.size === 0) storage.removeItem(keyFor(recipeId));
    else storage.setItem(keyFor(recipeId), JSON.stringify({ fp, done: [...ticks].sort((a, b) => a - b) }));
  } catch {
    // 隐私模式等情况下存不了，打勾照样能用，只是不保存
  }
}
