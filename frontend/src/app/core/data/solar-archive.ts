import { SolarDay, SolarLevel } from '../models/mission.model';

/**
 * Erupções solares REAIS registradas no DONKI (NASA/CCMC), de 23/04/2026 a 10/05/2026.
 * É um recorte de ARQUIVO: não representa o Sol de hoje e não mede a dose de radiação da base.
 * Fonte: https://ccmc.gsfc.nasa.gov/DONKI/WS/get/FLR
 * Formato: [data UTC, classe da erupção, número do registro no DONKI]
 */
const FLARES: readonly [string, string, number][] = [
  ['2026-04-23', 'M1.6', 45785],
  ['2026-04-23', 'M1.2', 45786],
  ['2026-04-23', 'M1.2', 45787],
  ['2026-04-23', 'M4.3', 45788],
  ['2026-04-23', 'M1.7', 45798],
  ['2026-04-23', 'M4.9', 45805],
  ['2026-04-24', 'X2.4', 45828],
  ['2026-04-24', 'X2.5', 45836],
  ['2026-04-24', 'M1.9', 45839],
  ['2026-04-24', 'M1.7', 45848],
  ['2026-04-24', 'M6.4', 45860],
  ['2026-04-25', 'M1.3', 45872],
  ['2026-04-25', 'M1.1', 45873],
  ['2026-04-26', 'M1.3', 45885],
  ['2026-04-26', 'M1.4', 45889],
  ['2026-04-26', 'M1.7', 45897],
  ['2026-04-26', 'M2.2', 45898],
  ['2026-04-26', 'M6.0', 45899],
  ['2026-04-27', 'M1.0', 45905],
  ['2026-04-28', 'M1.0', 45914],
  ['2026-04-28', 'M1.5', 45915],
  ['2026-04-28', 'M1.1', 45916],
  ['2026-05-02', 'C4.0', 45955],
  ['2026-05-02', 'C8.7', 45968],
  ['2026-05-04', 'M1.8', 45975],
  ['2026-05-07', 'M2.6', 46028],
  ['2026-05-10', 'M5.7', 46085],
];

export const ARCHIVE_FIRST_DAY = '2026-04-23';
export const ARCHIVE_DAYS = 18;

const CLASS_SCALE: Record<string, number> = { A: 0.01, B: 0.1, C: 1, M: 10, X: 100 };

/** Converte a classe da erupção (ex.: "M4.9") em um número comparável. */
export function flareStrength(flareClass: string): number {
  return (CLASS_SCALE[flareClass[0]] ?? 0) * (parseFloat(flareClass.slice(1)) || 0);
}

/** Regra do jogo (simplificada): X ou M5+ = forte; M1 a M4.9 = moderado; o resto = calmo. */
export function flareLevel(flareClass: string | null): SolarLevel {
  if (!flareClass) return 'calmo';
  const strength = flareStrength(flareClass);
  if (strength >= 50) return 'forte';
  return strength >= 10 ? 'moderado' : 'calmo';
}

export function archiveDay(index: number): SolarDay {
  const offset = ((index % ARCHIVE_DAYS) + ARCHIVE_DAYS) % ARCHIVE_DAYS;
  const date = new Date(Date.parse(ARCHIVE_FIRST_DAY + 'T00:00:00Z') + offset * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const flares = FLARES.filter((f) => f[0] === date).sort(
    (a, b) => flareStrength(b[1]) - flareStrength(a[1]),
  );
  const top = flares[0] ?? null;
  return {
    date,
    level: flareLevel(top?.[1] ?? null),
    strongest: top?.[1] ?? null,
    flares: flares.length,
    link: top ? `https://ccmc.gsfc.nasa.gov/DONKI/view/FLR/${top[2]}/-1` : null,
  };
}
