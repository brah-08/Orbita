import { describe, expect, it } from 'vitest';
import { Effects } from '../models/mission.model';
import { EVENTS } from './events';
import { ACTIONS } from './actions';
import * as E from './engine';
import { careful, play, random, rates, same } from './bots';
import { archiveDay } from '../data/solar-archive';

const hasCost = (e: Effects) =>
  [e.life, e.energy, e.safety, e.food, e.materials, ...Object.values(e.health ?? {})].some((v) => (v ?? 0) < 0);

describe('regras do jogo', () => {
  it('toda ação e toda alternativa de evento tem algum custo', () => {
    for (const dest of ['lua', 'marte'] as const) {
      const s = E.createMission(dest, 1);
      for (const a of ACTIONS) expect(hasCost(E.previewAction(s, a.id).effects), a.id).toBe(true);
    }
    for (const e of EVENTS) for (const o of e.options)
      expect(hasCost(o.effects) || !!o.ongoing, `${e.id}/${o.id}`).toBe(true);
  });
  it('cada destino tem os seus próprios eventos, com 2 ou mais alternativas', () => {
    for (const d of ['lua', 'marte']) expect(EVENTS.filter((e) => e.destination === d).length).toBeGreaterThanOrEqual(5);
    for (const e of EVENTS) { expect(e.options.length).toBeGreaterThanOrEqual(2); expect(e.options.some((o) => o.id === e.earthAdvice.optionId)).toBe(true); }
  });
  it('sempre sobra uma ação e uma alternativa quando os recursos acabam', () => {
    const s = { ...E.createMission('lua', 5), energy: 0, materials: 0 };
    expect(E.listActions(s).some((p) => p.available)).toBe(true);
    for (const e of EVENTS) expect(e.options.some((o) => !E.optionBlocked(s, o.effects)), e.id).toBe(true);
  });
  it('não permite duas ações no mesmo dia nem ação sem recursos', () => {
    const s = E.createMission('marte', 2);
    const after = E.applyAction(s, 'manutencao');
    expect(E.applyAction(after, 'agua')).toBe(after);
    const poor = { ...s, materials: 0 };
    expect(E.applyAction(poor, 'protecao')).toBe(poor);
  });
  it('a mesma semente gera a mesma missão', () => {
    expect(play('lua', 42, random)).toEqual(play('lua', 42, random));
  });
  it('preparar a base reduz o impacto do evento', () => {
    const s = E.createMission('lua', 3); const e = EVENTS[0];
    expect(E.eventImpact({ ...s, preparedDays: 2 }, e).safety!).toBeGreaterThan(E.eventImpact(s, e).safety!);
  });
  it('tempestade em Marte reduz a produção solar', () => {
    const s = E.createMission('marte', 3);
    const storm = { ...s, ongoing: [{ id: 'tempestade', label: '', daysLeft: 2, solarFactor: 0.6 }] };
    expect(E.computeBalance(storm).energy[0].value).toBeLessThan(E.computeBalance(s).energy[0].value);
  });
});

describe('comunicação com a Terra', () => {
  it('na Lua a resposta chega no mesmo dia; em Marte, só no dia seguinte', () => {
    const moon = E.contactEarth(E.createMission('lua', 4));
    expect(E.receiveReply(moon).comm.status).toBe('respondida');
    let mars = E.contactEarth({ ...E.createMission('marte', 4), plannedEvent: null });
    expect(E.receiveReply(mars)).toBe(mars);
    mars = E.endDay(E.applyAction(mars, 'manutencao'));
    expect(mars.day).toBe(2);
    expect(mars.comm.status).toBe('respondida');
  });
});

describe('arquivo solar', () => {
  it('classifica dias reais do DONKI', () => {
    expect(archiveDay(1)).toMatchObject({ date: '2026-04-24', level: 'forte', strongest: 'X2.5' });
    expect(archiveDay(6)).toMatchObject({ date: '2026-04-29', level: 'calmo', strongest: null });
    expect(archiveDay(18)).toEqual(archiveDay(0));
  });
});

describe('equilíbrio (100 missões por estratégia)', () => {
  for (const d of ['lua', 'marte'] as const)
    it(`${d}: jogar com atenção vale mais que jogar no acaso`, () => {
      const c = rates(d, careful), r = rates(d, random), o = rates(d, same);
      console.log(d, 'atento', c, 'acaso', r, 'sempre a mesma', o);
      expect(c.sucesso).toBeGreaterThan(r.sucesso);
      expect(c.sucesso).toBeGreaterThan(60);
      expect(o.sucesso).toBeLessThan(25);
      expect(c.eventos).toBeGreaterThan(5);
    });
});
