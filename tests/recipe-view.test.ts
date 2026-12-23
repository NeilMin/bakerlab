import { describe, it, expect } from 'vitest';
import { buildView } from '../src/lib/recipe-view';
import { EGG_POOL_KEY } from '../src/lib/scale';
import { chiffon, cookies, mixedEggs, rectCake, loafBread, microwaveMochi, noHeat, steamedBuns } from './fixtures/recipes';

const none = { target: null, haves: {} };

describe('buildView', () => {
  it('idle', () => {
    const v = buildView(cookies, none);
    expect(v.factor).toBe(1);
    expect(v.status).toEqual({ kind: 'idle', text: '在"我家有"填上不够的材料，可以填好几样。会自动按最缺的那样来算。' });
    expect(v.warningText).toBeNull(); expect(v.equivalentText).toBeNull();
    expect(v.rows[0]).toMatchObject({ haveKey: '黄油', baseText: '150g', outText: '150g', short: false });
  });
  it('butter only 100g', () => {
    const v = buildView(cookies, { target: null, haves: { 黄油: 100 } });
    expect(v.status).toEqual({ kind: 'short', text: '『黄油』最缺，按它算：全部 ×0.67' });
    expect(v.rows[0]).toMatchObject({ outText: '100g', short: true });
    expect(v.rows[4].outText).toBe('0.7g');
    expect(v.equivalentText).toBe('约 20 块');
    expect(v.warningText).toBe('⚠️ 烤温和时间不按比例换算，量变少通常要缩短时间，建议提前开始观察。配方：165°C / 330°F · 18–20 分钟');
  });
  it('split sugar marks both rows', () => {
    const v = buildView(chiffon, { target: null, haves: { 细砂糖: 50 } });
    expect(v.status.text).toBe('『细砂糖』最缺，按它算：全部 ×0.71');
    expect(v.rows.filter(r => r.short).length).toBe(2);
  });
  it('pooled eggs', () => {
    const v = buildView(chiffon, { target: null, haves: { [EGG_POOL_KEY]: 2 } });
    expect(v.status.text).toBe('『鸡蛋』最缺，按它算：全部 ×0.67');
    expect(v.rows[0]).toMatchObject({ baseText: '3 个', baseSub: '51g', outText: '2 个', outSub: '34g', short: true });
    expect(v.rows[5]).toMatchObject({ outText: '2 个', outSub: '66g', short: true });
    expect(v.rows[7]).toMatchObject({ haveKey: null, outText: '几滴' });
    expect(v.equivalentText).toBe('相当于约 4.9 寸圆模的量');
  });
  it('target only, target+short, target+enough', () => {
    const t4 = { type: 'round', size: 4, unit: '寸' } as const;
    const t8 = { type: 'round', size: 8, unit: '寸' } as const;
    expect(buildView(chiffon, { target: t4, haves: {} }).status).toEqual({ kind: 'target', text: '按 4 寸圆模计算：全部 ×0.44' });
    expect(buildView(chiffon, { target: t8, haves: { [EGG_POOL_KEY]: 2 } }).status.text)
      .toBe('『鸡蛋』最缺，按它算：全部 ×0.67。8 寸圆模需要 ×1.78，家里的不够');
    const enough = buildView(chiffon, { target: t4, haves: { [EGG_POOL_KEY]: 2 } });
    expect(enough.status).toEqual({ kind: 'ok', text: '家里的够用 ✓ 全部 ×0.44' });
    expect(enough.equivalentText).toBeNull();
    expect(buildView(chiffon, { target: t8, haves: {} }).warningText).toContain('量变多通常要延长时间');
  });
  it('enough at home without target stays ×1', () => {
    const v = buildView(cookies, { target: null, haves: { 黄油: 200 } });
    expect(v.factor).toBe(1); expect(v.status).toEqual({ kind: 'ok', text: '家里的够用 ✓ 全部 ×1.00' }); expect(v.warningText).toBeNull();
  });
  it('equivalent text for rect and loaf', () => {
    expect(buildView(rectCake, { target: null, haves: { 黄油: 64 } }).equivalentText).toBe('相当于约 16×8cm 长方形模的量（长宽按同比例算）');
    expect(buildView(loafBread, { target: null, haves: { 水: 120 } }).equivalentText).toBe('相当于约 300g 吐司盒的量');
  });
});

describe('buildView (en)', () => {
  it('idle and butter short', () => {
    expect(buildView(cookies, none, 'en').status.text).toBe('Fill in "I have" for anything you\'re short on — several is fine. The scarcest one sets the amount.');
    const v = buildView(cookies, { target: null, haves: { 黄油: 100 } }, 'en');
    expect(v.status.text).toBe('Short on butter: everything is ×0.67');
    expect(v.equivalentText).toBe('About 20 cookies');
    expect(v.warningText).toBe("⚠️ Baking temperature and time don't scale. A smaller batch usually bakes faster, so start checking early. Recipe: 330°F (165°C) · 18–20 min");
  });
  it('pooled eggs, text rows, equivalent pan', () => {
    const v = buildView(chiffon, { target: null, haves: { [EGG_POOL_KEY]: 2 } }, 'en');
    expect(v.status.text).toBe('Short on eggs: everything is ×0.67');
    expect(v.rows[0]).toMatchObject({ baseText: '3 yolks', baseSub: '51g', outText: '2 yolks', outSub: '34g' });
    expect(v.rows[5].outText).toBe('2 whites');
    expect(v.rows[7].outText).toBe('a few drops');
    expect(v.equivalentText).toBe('About the amount for one 4.9-inch round pan');
  });
  it('singular egg counts', () => {
    const v = buildView(mixedEggs, none, 'en');
    expect(v.rows[0].baseText).toBe('1 egg');
    expect(v.rows[1].baseText).toBe('1 yolk');
  });
  it('targets', () => {
    const t4 = { type: 'round', size: 4, unit: '寸' } as const;
    const t8 = { type: 'round', size: 8, unit: '寸' } as const;
    expect(buildView(chiffon, { target: t4, haves: {} }, 'en').status.text).toBe('Scaled for 4-inch round pan: everything ×0.44');
    expect(buildView(chiffon, { target: t8, haves: { [EGG_POOL_KEY]: 2 } }, 'en').status.text)
      .toBe("Short on eggs: everything is ×0.67. Scaling for 8-inch round pan needs ×1.78, but you don't have enough");
    expect(buildView(chiffon, { target: t4, haves: { [EGG_POOL_KEY]: 2 } }, 'en').status.text).toBe('You have enough ✓ Everything ×0.44');
    expect(buildView(chiffon, { target: t8, haves: {} }, 'en').warningText).toContain('A bigger batch usually needs longer');
  });
  it('rect and loaf equivalents', () => {
    expect(buildView(rectCake, { target: null, haves: { 黄油: 64 } }, 'en').equivalentText).toBe('About the amount for one 16×8 cm rectangular pan (same proportions)');
    expect(buildView(loafBread, { target: null, haves: { 水: 120 } }, 'en').equivalentText).toBe('About the amount for one 300 g loaf pan');
  });
});

describe('buildView cooking method warnings', () => {
  const double = { target: { type: 'count', count: 16 }, haves: {} } as const;
  it('steamed recipe warns about steaming time, not the oven', () => {
    expect(buildView(steamedBuns, double).warningText).toBe(
      '⚠️ 蒸的时间不按比例换算，主要看每个的大小和厚度；一锅放不下就分批蒸。配方：15 分钟（上汽后大火蒸）；5 分钟（关火焖）',
    );
    expect(buildView(steamedBuns, double, 'en').warningText).toBe(
      "⚠️ Steaming time doesn't scale; it depends on the size and thickness of each piece. If they don't all fit, steam in batches. Recipe: 15 min — over high heat once steaming; 5 min — heat off, lid on",
    );
  });
  it('microwave recipe warns that microwave time does not scale', () => {
    const double = { target: { type: 'count', count: 24 }, haves: {} } as const;
    expect(buildView(microwaveMochi, double).warningText).toBe(
      '⚠️ 微波时间不按比例换算：量多了要加时间，量少了要减时间，建议分次加热、边热边看。配方：2 分钟（高火）',
    );
    expect(buildView(microwaveMochi, double, 'en').warningText).toBe(
      "⚠️ Microwave time doesn't scale. A bigger batch needs longer and a smaller one less, so heat in short bursts and check as you go. Recipe: 2 min — on high",
    );
  });
  it('no-heat recipe shows no warning when scaled', () => {
    expect(buildView(noHeat, { target: { type: 'count', count: 8 }, haves: {} }).warningText).toBeNull();
    expect(buildView(noHeat, { target: { type: 'count', count: 8 }, haves: {} }, 'en').warningText).toBeNull();
  });
});
