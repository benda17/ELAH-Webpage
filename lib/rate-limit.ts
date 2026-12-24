// A fixed-window counter in this server instance's memory. Each instance counts on its own, so this slows a
// single abuser down and is not a firewall: put a limit at the edge for anything stronger.

const MAX_KEYS = 5000;
const windows = new Map<string, { count: number; resets: number }>();

/** Counts one attempt for `key`. Returns 0 if it is allowed, else the seconds until it will be. */
export function rateLimited(key: string, limit: number, windowMs: number, now = Date.now()): number {
  let entry = windows.get(key);
  if (!entry || entry.resets <= now) {
    if (windows.size >= MAX_KEYS) {
      windows.forEach((value, k) => {
        if (value.resets <= now) windows.delete(k);
      });
      // Still full: forget the oldest rather than grow without end.
      if (windows.size >= MAX_KEYS) windows.delete(windows.keys().next().value as string);
    }
    entry = { count: 0, resets: now + windowMs };
    windows.set(key, entry);
  }
  entry.count += 1;
  return entry.count > limit ? Math.ceil((entry.resets - now) / 1000) : 0;
}
