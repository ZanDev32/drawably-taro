let uid = 0;

export function nextId(prefix: string): string {
  uid += 1;
  return `${prefix}-${uid}`;
}
