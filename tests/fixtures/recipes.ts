import type { Recipe } from '../../src/lib/recipe-schema';

const base = { added: new Date('2026-11-16'), draft: false } as const;

export const chiffon: Recipe = {
  ...base,
  title: '6 寸戚风蛋糕',
  category: '蛋糕',
  basis: { type: 'round', size: 6, unit: '寸' },
  groups: [
    {
      name: '蛋黄糊',
      items: [
        { name: '蛋黄', grams: 51, egg: 'yolk' },
        { name: '细砂糖', grams: 20 },
        { name: '牛奶', grams: 45, brand: '示例牛奶' },
        { name: '玉米油', grams: 30 },
        { name: '低筋面粉', grams: 50 },
      ],
    },
    {
      name: '蛋白霜',
      items: [
        { name: '蛋白', grams: 99, egg: 'white' },
        { name: '细砂糖', grams: 50 },
        { name: '柠檬汁', text: '几滴' },
      ],
    },
  ],
  bake: [{ topC: 150, bottomC: 140, time: '50 分钟' }],
  steps: ['按配方做蛋黄糊和蛋白霜，混合后入模烘烤。'],
};

export const cookies: Recipe = {
  ...base,
  title: '黄油曲奇',
  category: '饼干',
  basis: { type: 'count', count: 30, unit: '块' },
  groups: [
    {
      items: [
        { name: '黄油', grams: 150, brand: '示例黄油 无盐' },
        { name: '糖粉', grams: 50 },
        { name: '全蛋液', grams: 40, egg: 'whole' },
        { name: '低筋面粉', grams: 180 },
        { name: '盐', grams: 1 },
      ],
    },
  ],
  bake: [{ tempC: 165, time: '18–20 分钟' }],
  steps: ['黄油打发，加入其余材料拌匀，挤出造型后烘烤。'],
};

export const mixedEggs: Recipe = {
  ...base,
  title: '混合蛋测试',
  category: '其他',
  basis: { type: 'count', count: 12, unit: '个' },
  groups: [
    {
      items: [
        { name: '全蛋', grams: 50, egg: 'whole' },
        { name: '蛋黄', grams: 17, egg: 'yolk' },
        { name: '低筋面粉', grams: 100 },
      ],
    },
  ],
  bake: [{ tempC: 170, time: '20 分钟' }],
  steps: ['拌匀后烘烤。'],
};

export const rectCake: Recipe = {
  ...base,
  title: '长方形蛋糕测试',
  category: '蛋糕',
  basis: { type: 'rect', length: 20, width: 10 },
  groups: [{ items: [{ name: '黄油', grams: 100 }, { name: '低筋面粉', grams: 100 }] }],
  bake: [{ tempC: 170, time: '30 分钟' }],
  steps: ['拌匀后烘烤。'],
};

export const loafBread: Recipe = {
  ...base,
  title: '吐司测试',
  category: '吐司',
  basis: { type: 'loaf', capacity: 450 },
  groups: [{ items: [{ name: '高筋面粉', grams: 270 }, { name: '水', grams: 180 }] }],
  bake: [{ tempC: 180, time: '35 分钟' }],
  steps: ['揉面发酵后烘烤。'],
};
