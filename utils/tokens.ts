export type Pronouns = 'he/him'|'she/her'|'they/them'|string;

export function prn(p: Pronouns) {
  const v = (p||'they/them').toLowerCase();
  const they = v.includes('she') ? 'she' : v.includes('he') ? 'he' : 'they';
  const them = v.includes('she') ? 'her' : v.includes('he') ? 'him' : 'them';
  const their = v.includes('she') ? 'her' : v.includes('he') ? 'his' : 'their';
  const theirs = v.includes('she') ? 'hers' : v.includes('he') ? 'his' : 'theirs';
  const is_are = they === 'they' ? 'are' : 'is';
  const has_have = they === 'they' ? 'have' : 'has';
  const does_do = they === 'they' ? 'do' : 'does';
  return { they, them, their, theirs, is_are, has_have, does_do };
}

export function applyTokens(template: string, ctx: Record<string,string>) {
  let out = template || '';
  for (const [k,v] of Object.entries(ctx)) {
    const re = new RegExp(`\\{${k}\\}`, 'gi');
    out = out.replace(re, v ?? '');
  }
  return out;
}
