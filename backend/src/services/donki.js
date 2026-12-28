// A NASA mudou o DONKI para o primeiro endereço em 2026. O segundo é o antigo, usado só se o novo falhar.
const HOSTS = ['https://ccmc.gsfc.nasa.gov', 'https://kauai.ccmc.gsfc.nasa.gov'];
const TTL = 60 * 60 * 1000;
let cache = null;

const day = (d) => d.toISOString().slice(0, 10);

async function query(url, fetchImpl) {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(8_000) });
  if (!res.ok) throw new Error(`DONKI HTTP ${res.status}`);
  const text = await res.text();
  const list = text.trim() ? JSON.parse(text) : [];
  if (!Array.isArray(list)) throw new Error('DONKI: formato inesperado');
  return list;
}

/** Erupções solares registradas no DONKI nos últimos 30 dias, com cache de 1 hora. */
export async function recentFlares(fetchImpl = fetch, now = new Date()) {
  if (cache && now - cache.at < TTL) return cache.data;
  const from = day(new Date(now - 30 * 86_400_000));
  const to = day(now);
  const path = `/DONKI/WS/get/FLR?startDate=${from}&endDate=${to}`;
  const list = await query(HOSTS[0] + path, fetchImpl).catch((e) => {
    console.warn('[donki] endereço novo falhou:', e.message);
    return query(HOSTS[1] + path, fetchImpl);
  });
  const flares = list
    .filter((f) => /^[ABCMX]\d/.test(f.classType ?? ''))
    .map((f) => ({
      classType: String(f.classType),
      peakTime: String(f.peakTime ?? f.beginTime ?? ''),
      link: /^https:\/\/[\w.]+\.nasa\.gov\//.test(f.link ?? '') ? f.link : null,
    }))
    .reverse()
    .slice(0, 12);
  const data = { mode: 'recente', from, to, fetchedAt: now.toISOString(), flares };
  cache = { at: now, data };
  return data;
}

export const clearDonkiCache = () => (cache = null);
