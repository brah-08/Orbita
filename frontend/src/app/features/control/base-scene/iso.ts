/** Projeção isométrica simples: converte coordenadas da planta (x, y, altura z) em pontos da tela. */
export const UNIT = 44;
export const ORIGIN = { x: 450, y: 118 };

export type P3 = [number, number, number];

export function iso(x: number, y: number, z = 0): [number, number] {
  return [ORIGIN.x + (x - y) * 0.866 * UNIT, ORIGIN.y + (x + y) * 0.5 * UNIT - z * UNIT];
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function poly(...pts: P3[]): string {
  return 'M' + pts.map((p) => iso(...p).map(r1).join(' ')).join('L') + 'Z';
}

export function line(...pts: P3[]): string {
  return 'M' + pts.map((p) => iso(...p).map(r1).join(' ')).join('L');
}

export interface Face { d: string; fill: string; opacity?: number; stroke?: string; width?: number }

/** Caixa com três faces visíveis. */
export function box(x: number, y: number, z: number, w: number, d: number, h: number, [top, left, right]: string[]): Face[] {
  return [
    { d: poly([x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]), fill: left },
    { d: poly([x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]), fill: right },
    { d: poly([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]), fill: top },
  ];
}

const RX = 0.866 * Math.SQRT2 * UNIT;
const RY = 0.5 * Math.SQRT2 * UNIT;

export function disc(x: number, y: number, z: number, r: number, fill: string): Face {
  const [cx, cy] = iso(x, y, z).map(r1);
  const a = r1(r * RX), b = r1(r * RY);
  return { d: `M${cx - a} ${cy}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`, fill };
}

export function cylinder(x: number, y: number, z: number, r: number, h: number, body: string, top: string, shade?: string): Face[] {
  const [cx, cy] = iso(x, y, z).map(r1);
  const a = r1(r * RX), b = r1(r * RY), hh = r1(h * UNIT);
  const faces: Face[] = [{ d: `M${cx - a} ${cy - hh}V${cy}A${a} ${b} 0 0 0 ${cx + a} ${cy}V${cy - hh}Z`, fill: body }];
  if (shade) faces.push({ d: `M${cx + a * 0.25} ${cy - hh}V${cy + b * 0.97}A${a} ${b} 0 0 0 ${cx + a} ${cy}V${cy - hh}Z`, fill: shade });
  return [...faces, disc(x, y, z + h, r, top)];
}

export function dome(x: number, y: number, z: number, r: number, height: number, body: string, shade: string): Face[] {
  const [cx, cy] = iso(x, y, z).map(r1);
  const a = r1(r * RX), b = r1(r * RY), h = r1(height * UNIT);
  return [
    { d: `M${cx - a} ${cy}A${a} ${h} 0 0 1 ${cx + a} ${cy}A${a} ${b} 0 0 1 ${cx - a} ${cy}Z`, fill: body },
    { d: `M${cx + a * 0.2} ${cy - h * 0.98}A${a} ${h} 0 0 1 ${cx + a} ${cy}A${a} ${b} 0 0 1 ${cx + a * 0.1} ${cy + b}Q${cx + a * 0.62} ${cy - h * 0.25} ${cx + a * 0.2} ${cy - h * 0.98}Z`, fill: shade },
  ];
}

/** Túnel em arco (estufa), ao longo do eixo x. */
export function tunnel(x: number, y: number, length: number, r: number, fill: string, end: string): { shell: Face[]; ribs: string[] } {
  const arc = (px: number): P3[] => Array.from({ length: 13 }, (_, i) => {
    const t = (Math.PI * i) / 12;
    return [px, y + r + Math.cos(t) * r, Math.sin(t) * r * 1.05];
  });
  const near = arc(x + length);
  const far = arc(x);
  return {
    shell: [{ d: poly(...far, ...[...near].reverse()), fill }, { d: poly(...near), fill: end }],
    ribs: [0, 0.25, 0.5, 0.75, 1].map((t) => line(...arc(x + length * t))),
  };
}
