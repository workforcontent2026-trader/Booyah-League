export type SearchParams = { [key: string]: string | string[] | undefined };

export function param(sp: SearchParams, key: string): string | undefined {
  const value = sp[key];
  return Array.isArray(value) ? value[0] : value;
}
