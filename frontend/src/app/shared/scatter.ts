/** Posição pseudoaleatória fixa entre 0 e 1, para espalhar estrelas sempre no mesmo lugar. */
export function scatter(index: number, salt: number): number {
  const v = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}
