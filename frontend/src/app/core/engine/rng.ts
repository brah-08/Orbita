/** Gerador pseudoaleatório (mulberry32). Guardar o estado permite recarregar a página sem mudar a sorte. */
export function nextRandom(state: { rng: number }): number {
  state.rng = (state.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(state.rng ^ (state.rng >>> 15), 1 | state.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randomBetween(state: { rng: number }, min: number, max: number): number {
  return min + nextRandom(state) * (max - min);
}
