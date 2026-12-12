/** Decimal sizes, as disks are sold: `1.0 TB`, `64 GB`. */
export function size(bytes: number): string {
  if (bytes >= 1e12) return `${(bytes / 1e12).toFixed(1)} TB`;
  if (bytes >= 100e9) return `${Math.round(bytes / 1e9)} GB`;
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(bytes >= 10e9 ? 0 : 1)} GB`;
  return `${Math.round(bytes / 1e6)} MB`;
}

/** Binary sizes for partitions that are defined in GiB. */
export function sizeBinary(bytes: number): string {
  const gib = bytes / 2 ** 30;
  return Number.isInteger(gib) ? `${gib} GiB` : size(bytes);
}

/** `4.1 of 12.0 GB`: both numbers in the same unit, one decimal. */
export function progressCount(done: number, total: number): string {
  return `${(done / 1e9).toFixed(1)} of ${(total / 1e9).toFixed(1)} GB`;
}

/** Pick `n` distinct word positions (1-based), sorted, for the recovery-phrase check. */
export function pickPositions(count: number, n: number, rand: () => number = Math.random): number[] {
  const all = Array.from({ length: count }, (_, i) => i + 1);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [all[i], all[j]] = [all[j]!, all[i]!];
  }
  return all.slice(0, n).sort((a, b) => a - b);
}

/** Column-major order for the 4 × 6 word grid: 1–6 down the first column. */
export function columnMajor<T>(items: T[], rows: number): { item: T; n: number }[] {
  const cols = Math.ceil(items.length / rows);
  const out: { item: T; n: number }[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = c * rows + r;
      if (i < items.length) out.push({ item: items[i]!, n: i + 1 });
    }
  return out;
}
