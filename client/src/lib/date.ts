// D1 CURRENT_TIMESTAMP values come back as "YYYY-MM-DD HH:MM:SS" strings in
// UTC. Without an explicit timezone marker, browsers parse them as local
// time, so normalize to an ISO string with a trailing "Z" before creating
// the Date.
export function parseServerDate(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) {
    return new Date(`${value.replace(" ", "T")}Z`);
  }
  return new Date(value);
}
