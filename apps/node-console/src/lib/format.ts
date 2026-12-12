/** Display helpers shared by the views. */

/** `abcd…wxyz` */
export const shortHash = (h: string): string => `${h.slice(0, 4)}…${h.slice(-4)}`;

/** Splits a hex hash into 4-character groups for eye comparison. */
export const hashGroups = (h: string): string[] => h.match(/.{1,4}/g) ?? [];

/** `HH:MM:SS.mmm` in UTC. */
export const utcTime = (d: Date): string => d.toISOString().slice(11, 23);

/** `HH:MM:SS` in UTC. */
export const utcClock = (d: Date): string => d.toISOString().slice(11, 19);

/** Seconds as `MM:SS`. */
export const mmss = (s: number): string =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export const secondsLeft = (expiresAt: number, now: number): number =>
  Math.max(0, Math.round((expiresAt - now) / 1000));

export const agoText = (then: number, now: number): string => {
  const d = Math.max(0, Math.round((now - then) / 1000));
  return d < 60 ? `${d} s ago` : `${Math.round(d / 60)} min ago`;
};

export const plural = (n: number, one: string, many = `${one}s`): string => (n === 1 ? one : many);
