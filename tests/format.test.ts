import { describe, it, expect } from 'vitest';
import * as f from '../src/lib/format';

describe('format', () => {
  it('formatGrams', () => {
    expect(f.formatGrams(4.444)).toBe('4.4'); expect(f.formatGrams(2)).toBe('2.0');
    expect(f.formatGrams(9.96)).toBe('10'); expect(f.formatGrams(22.2)).toBe('22'); expect(f.formatGrams(0.25)).toBe('0.3');
  });
  it('trimNumber / formatCount', () => {
    expect(f.trimNumber(4.911)).toBe('4.9'); expect(f.trimNumber(16)).toBe('16'); expect(f.formatCount(3)).toBe('3'); expect(f.formatCount(1.333)).toBe('1.3');
  });
  it('cToF rounds to nearest 5', () => {
    expect(f.cToF(165)).toBe(330); expect(f.cToF(150)).toBe(300); expect(f.cToF(180)).toBe(355); expect(f.cToF(200)).toBe(390); expect(f.cToF(140)).toBe(285);
  });
  it('formatBakeStage', () => {
    expect(f.formatBakeStage({ tempC: 165, time: '45 分钟', time_en: 'x' })).toBe('165°C / 330°F · 45 分钟');
    expect(f.formatBakeStage({ topC: 160, bottomC: 150, time: '50 分钟', time_en: 'x' })).toBe('上火 160°C / 320°F，下火 150°C / 300°F · 50 分钟');
    expect(f.formatBakeStage({ tempC: 180, time: '20 分钟', time_en: 'x', note: '最后 10 分钟盖锡纸' })).toBe('180°C / 355°F · 20 分钟（最后 10 分钟盖锡纸）');
  });
  it('formatBake joins stages with ；', () => {
    expect(f.formatBake([{ tempC: 180, time: '10 分钟', time_en: 'x' }, { tempC: 165, time: '20 分钟', time_en: 'x' }])).toBe('180°C / 355°F · 10 分钟；165°C / 330°F · 20 分钟');
  });
  it('factorText', () => {
    expect(f.factorText(2 / 3)).toBe('×0.67');
  });
  it('basisLabel', () => {
    expect(f.basisLabel({ type: 'round', size: 6, unit: '寸' })).toBe('6 寸圆模');
    expect(f.basisLabel({ type: 'round', size: 18, unit: 'cm' })).toBe('18cm 圆模');
    expect(f.basisLabel({ type: 'square', size: 8, unit: '寸' })).toBe('8 寸方模');
    expect(f.basisLabel({ type: 'rect', length: 20, width: 10 })).toBe('20×10cm 长方形模');
    expect(f.basisLabel({ type: 'loaf', capacity: 450 })).toBe('450g 吐司盒');
    expect(f.basisLabel({ type: 'count', count: 30, unit: '块', unit_en: 'cookies' })).toBe('30 块');
  });
  it('parseAmount handles Chinese IME input', () => {
    expect(f.parseAmount('100')).toBe(100); expect(f.parseAmount('１００')).toBe(100);
    expect(f.parseAmount('1.5')).toBe(1.5); expect(f.parseAmount('1,5')).toBe(1.5); expect(f.parseAmount('1．5')).toBe(1.5); expect(f.parseAmount('1。5')).toBe(1.5);
    expect(f.parseAmount(' 100g ')).toBe(100);
    for (const bad of ['', '0', '-5', 'abc']) expect(f.parseAmount(bad)).toBeNull();
  });
  it('jsonForScript escapes </script>', () => {
    const s = f.jsonForScript({ a: '</script><b>' });
    expect(s).not.toMatch(/<\//); expect(JSON.parse(s)).toEqual({ a: '</script><b>' });
  });
});

describe('format (en)', () => {
  it('basisLabel', () => {
    expect(f.basisLabel({ type: 'round', size: 6, unit: '寸' }, 'en')).toBe('6-inch round pan');
    expect(f.basisLabel({ type: 'round', size: 18, unit: 'cm' }, 'en')).toBe('18 cm round pan');
    expect(f.basisLabel({ type: 'square', size: 8, unit: '寸' }, 'en')).toBe('8-inch square pan');
    expect(f.basisLabel({ type: 'rect', length: 20, width: 10 }, 'en')).toBe('20×10 cm rectangular pan');
    expect(f.basisLabel({ type: 'loaf', capacity: 450 }, 'en')).toBe('450 g loaf pan');
    expect(f.basisLabel({ type: 'count', count: 30, unit: '块', unit_en: 'cookies' }, 'en')).toBe('30 cookies');
  });
  it('formatBakeStage / formatBake', () => {
    expect(f.formatBakeStage({ tempC: 165, time: '45 分钟', time_en: '45 min' }, 'en')).toBe('330°F (165°C) · 45 min');
    expect(f.formatBakeStage({ topC: 160, bottomC: 150, time: '50 分钟', time_en: '50 min' }, 'en'))
      .toBe('Top heat 320°F (160°C), bottom heat 300°F (150°C) · 50 min');
    expect(f.formatBakeStage({ tempC: 180, time: '20 分钟', time_en: '20 min', note: '最后 10 分钟盖锡纸', note_en: 'cover with foil for the last 10 min' }, 'en'))
      .toBe('355°F (180°C) · 20 min — cover with foil for the last 10 min');
    expect(f.formatBake([{ tempC: 180, time: '10 分钟', time_en: '10 min' }, { tempC: 165, time: '20 分钟', time_en: '20 min' }], 'en'))
      .toBe('355°F (180°C) · 10 min; 330°F (165°C) · 20 min');
  });
});

describe('format steam', () => {
  const stages = [
    { time: '15 分钟', time_en: '15 min', note: '上汽后大火蒸', note_en: 'over high heat once steaming' },
    { time: '5 分钟', time_en: '5 min', note: '关火焖', note_en: 'heat off, lid on' },
  ];
  it('formatTimedStage', () => {
    expect(f.formatTimedStage(stages[0])).toBe('15 分钟（上汽后大火蒸）');
    expect(f.formatTimedStage({ time: '15 分钟', time_en: '15 min' })).toBe('15 分钟');
    expect(f.formatTimedStage(stages[0], 'en')).toBe('15 min — over high heat once steaming');
  });
  it('formatTimed joins stages', () => {
    expect(f.formatTimed(stages)).toBe('15 分钟（上汽后大火蒸）；5 分钟（关火焖）');
    expect(f.formatTimed(stages, 'en')).toBe('15 min — over high heat once steaming; 5 min — heat off, lid on');
  });
});
