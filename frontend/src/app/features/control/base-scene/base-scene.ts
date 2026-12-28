import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MissionState, ModuleId } from '../../../core/models/mission.model';
import { MODULE_IDS, MODULE_INFO } from '../../../core/data/destinations';
import { indicatorStatus, solarToday } from '../../../core/engine/engine';
import { STATUS_LABEL } from '../../../shared/indicator/indicator';
import { ICON_PATHS, IconName } from '../../../shared/icon/icon-paths';
import { Face, box, cylinder, disc, dome, iso, line, poly, tunnel } from './iso';
import { scatter } from '../../../shared/scatter';

interface Shape { id: ModuleId; faces: Face[]; strokes: { d: string; color: string; width: number }[]; pin: [number, number] }

const WHITE = ['#f1f6f7', '#c3d2d9', '#94a9b5'];
const NAVY = ['#35597a', '#24425f', '#1a324b'];
const TEAL = ['#77d6d0', '#29b6b0', '#1e8a86'];

/** Desenho isométrico da base. Cada módulo é um botão e mostra a própria condição. */
@Component({
  selector: 'app-base-scene',
  templateUrl: './base-scene.html',
  styleUrl: './base-scene.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BaseScene {
  readonly state = input.required<MissionState>();
  readonly selected = input<ModuleId | null>(null);
  readonly pick = output<ModuleId>();

  protected readonly info = MODULE_INFO;
  protected readonly icons = ICON_PATHS as Record<string, string>;
  protected readonly stars = Array.from({ length: 60 }, (_, i) => [scatter(i, 1) * 900, scatter(i, 2) * 190, 0.7 + ((i * 7) % 4) / 3, 0.3 + ((i * 5) % 6) / 10]);
  protected readonly shapes = this.build();
  protected readonly pad = poly([0.2, 0.2, 0], [9.8, 0.2, 0], [9.8, 9.8, 0], [0.2, 9.8, 0]);
  protected readonly tubes = [line([5, 5, 0.25], [5, 1.9, 0.25]), line([5, 5, 0.25], [1.9, 5, 0.25]), line([5, 5, 0.25], [8.2, 5, 0.25], [8.2, 3, 0.25]), line([5, 5, 0.25], [5, 8.2, 0.25], [3, 8.2, 0.25]), line([5, 5, 0.25], [7.7, 7.7, 0.25])];
  protected readonly shield = this.shieldDome();

  protected readonly health = computed(() => Object.fromEntries(MODULE_IDS.map((id) => {
    const value = Math.round(this.state().modules[id].health);
    return [id, { value, status: indicatorStatus(value), label: STATUS_LABEL[indicatorStatus(value)] }];
  })) as Record<ModuleId, { value: number; status: string; label: string }>);
  protected readonly storm = computed(() => this.state().ongoing.some((o) => o.id === 'tempestade'));
  protected readonly dusty = computed(() => this.state().ongoing.some((o) => (o.solarFactor ?? 1) < 1));
  protected readonly solar = computed(() => solarToday(this.state()).level);
  protected readonly growing = computed(() => this.state().delayed.some((d) => d.label === 'Colheita da estufa'));
  protected readonly shieldOpacity = computed(() => 0.06 + (this.state().safety / 100) * 0.5);

  protected iconPath(name: string): string {
    return ICON_PATHS[name as IconName] ?? '';
  }

  private shieldDome() {
    const [cx, cy] = iso(5, 5, 0);
    return { cx, cy, rx: 372, ry: 205, top: 285 };
  }

  private build(): Shape[] {
    const pin = (x: number, y: number, z: number) => iso(x, y, z);
    const windows = (x: number, y: number, z: number, n: number, gap: number, h: number): Face[] =>
      Array.from({ length: n }, (_, i) => ({ d: poly([x + i * gap, y, z], [x + i * gap + gap * 0.6, y, z], [x + i * gap + gap * 0.6, y, z + h], [x + i * gap, y, z + h]), fill: '#ffe3a3' }));

    // Energia: três fileiras de painéis inclinados.
    const panels: Face[] = [];
    const panelLines: Shape['strokes'] = [];
    for (const px of [3.4, 5, 6.6]) {
      panels.push(...box(px + 0.55, 1.05, 0, 0.14, 0.14, 0.75, NAVY));
      const a = [px, 0.55, 1.35] as const, w = 1.35, d = 1.25, drop = 0.8;
      panels.push({ d: poly([a[0], a[1], a[2]], [a[0] + w, a[1], a[2]], [a[0] + w, a[1] + d, a[2] - drop], [a[0], a[1] + d, a[2] - drop]), fill: '#1f5f9c', stroke: '#e8f0f2', width: 2 });
      for (const t of [1 / 3, 2 / 3]) panelLines.push({ d: line([a[0] + w * t, a[1], a[2]], [a[0] + w * t, a[1] + d, a[2] - drop]), color: '#8fc3ea', width: 1.4 });
      for (const t of [1 / 3, 2 / 3]) panelLines.push({ d: line([a[0], a[1] + d * t, a[2] - drop * t], [a[0] + w, a[1] + d * t, a[2] - drop * t]), color: '#8fc3ea', width: 1.4 });
    }

    const green = tunnel(6.5, 6.5, 2.9, 0.95, '#a9e6dc', '#c9f2ea');
    const plants: Face[] = Array.from({ length: 6 }, (_, i) => dome(6.9 + i * 0.42, 7.45, 0.12, 0.27, 0.62, '#4fae6a', '#37875a')).flat();

    const shapes: Shape[] = [
      { id: 'energia', faces: panels, strokes: panelLines, pin: pin(5.7, 0.9, 1.75) },
      {
        id: 'suporte',
        faces: [...box(0.7, 4, 0, 1.9, 1.9, 0.9, WHITE), ...windows(0.95, 5.9, 0.35, 3, 0.55, 0.25), ...cylinder(1.2, 4.6, 0.9, 0.42, 1, '#d7e3e8', '#f1f6f7', '#a9bcc7'), ...cylinder(2, 5.2, 0.9, 0.42, 1, '#29b6b0', '#77d6d0', '#1e8a86')],
        strokes: [], pin: pin(1.6, 4.9, 2.4),
      },
      {
        id: 'armazem',
        faces: [...box(7.4, 2.7, 0, 1.9, 0.95, 0.85, NAVY), ...box(7.4, 3.75, 0, 1.9, 0.95, 0.85, WHITE), ...box(7.6, 3.1, 0.85, 1.4, 0.95, 0.75, ['#f0cb80', '#e5b454', '#b98a35'])],
        strokes: [{ d: line([7.6, 4.05, 1.2], [9, 4.05, 1.2]), color: '#8a6726', width: 2 }], pin: pin(8.3, 3.6, 2.2),
      },
      {
        id: 'habitat',
        faces: [...cylinder(5, 5, 0, 1.75, 0.55, '#c3d2d9', '#dfe9ec', '#94a9b5'), ...dome(5, 5, 0.55, 1.6, 1.75, '#f1f6f7', '#c3d2d9'), ...box(4.65, 6.5, 0, 0.75, 0.75, 0.75, TEAL), { d: poly([4.85, 7.25, 0], [5.2, 7.25, 0], [5.2, 7.25, 0.55], [4.85, 7.25, 0.55]), fill: '#0b1220' }],
        strokes: [], pin: pin(5, 5, 2.75),
      },
      {
        id: 'agua',
        faces: [...box(1.5, 7.3, 0, 2, 1.7, 0.3, NAVY), ...cylinder(2, 7.8, 0.3, 0.55, 1.15, '#d7e3e8', '#f1f6f7', '#a9bcc7'), ...cylinder(2, 7.8, 0.3, 0.555, 0.55, '#3f9fd0', '#3f9fd0', '#2b7aa5'), ...cylinder(3, 8.4, 0.3, 0.55, 1.15, '#d7e3e8', '#f1f6f7', '#a9bcc7'), ...cylinder(3, 8.4, 0.3, 0.555, 0.75, '#3f9fd0', '#3f9fd0', '#2b7aa5')],
        strokes: [], pin: pin(2.5, 8.1, 1.95),
      },
      {
        id: 'estufa',
        faces: [disc(0, 0, -50, 0, 'none'), { d: poly([6.4, 6.4, 0], [9.5, 6.4, 0], [9.5, 8.5, 0], [6.4, 8.5, 0]), fill: '#2b4a63' }, ...plants, ...green.shell.map((f) => ({ ...f, opacity: 0.42 }))],
        strokes: green.ribs.map((d) => ({ d, color: '#f1f6f7', width: 2.4 })), pin: pin(8, 7.4, 1.75),
      },
      {
        id: 'protecao',
        faces: [...cylinder(1.8, 1.8, 0, 0.75, 0.35, '#24425f', '#35597a', '#1a324b'), ...cylinder(1.8, 1.8, 0.35, 0.22, 1.7, '#c3d2d9', '#f1f6f7', '#94a9b5'), ...cylinder(1.8, 1.8, 1.25, 0.55, 0.16, '#29b6b0', '#77d6d0', '#1e8a86'), ...dome(1.8, 1.8, 2.05, 0.4, 0.55, '#77d6d0', '#29b6b0')],
        strokes: [], pin: pin(1.8, 1.8, 3),
      },
    ];
    const order: ModuleId[] = ['protecao', 'energia', 'suporte', 'armazem', 'habitat', 'agua', 'estufa'];
    return order.map((id) => shapes.find((s) => s.id === id)!);
  }
}
