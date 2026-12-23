import type { Recipe } from '../../src/lib/recipe-schema';

const base = { added: new Date('2026-11-16'), draft: false } as const;

export const chiffon: Recipe = {
  ...base,
  title: '6 寸戚风蛋糕',
  title_en: '6-inch Chiffon Cake',
  category: '蛋糕',
  basis: { type: 'round', size: 6, unit: '寸' },
  groups: [
    {
      name: '蛋黄糊',
      name_en: 'Yolk batter',
      items: [
        { name: '蛋黄', grams: 51, egg: 'yolk' },
        { name: '细砂糖', grams: 20 },
        { name: '牛奶', grams: 45, brand: '示例牛奶', brand_en: 'Sample Milk' },
        { name: '玉米油', grams: 30 },
        { name: '低筋面粉', grams: 50 },
      ],
    },
    {
      name: '蛋白霜',
      name_en: 'Meringue',
      items: [
        { name: '蛋白', grams: 99, egg: 'white' },
        { name: '细砂糖', grams: 50 },
        { name: '柠檬汁', text: '几滴', text_en: 'a few drops' },
      ],
    },
  ],
  bake: [{ topC: 150, bottomC: 140, time: '50 分钟', time_en: '50 min' }],
  steps: ['按配方做蛋黄糊和蛋白霜，混合后入模烘烤。'],
  steps_en: ['Make the yolk batter and the meringue, fold together, pour into the pan and bake.'],
};

export const cookies: Recipe = {
  ...base,
  title: '黄油曲奇',
  title_en: 'Butter Cookies',
  category: '饼干',
  basis: { type: 'count', count: 30, unit: '块', unit_en: 'cookies' },
  groups: [
    {
      items: [
        { name: '黄油', grams: 150, brand: '示例黄油 无盐', brand_en: 'Sample Butter, unsalted' },
        { name: '糖粉', grams: 50 },
        { name: '全蛋液', grams: 40, egg: 'whole' },
        { name: '低筋面粉', grams: 180 },
        { name: '盐', grams: 1 },
      ],
    },
  ],
  bake: [{ tempC: 165, time: '18–20 分钟', time_en: '18–20 min' }],
  steps: ['黄油打发，加入其余材料拌匀，挤出造型后烘烤。'],
  steps_en: ['Whip the butter, mix in the remaining ingredients, pipe into shapes and bake.'],
};

export const mixedEggs: Recipe = {
  ...base,
  title: '混合蛋测试',
  title_en: 'Mixed Egg Test',
  category: '其他',
  basis: { type: 'count', count: 12, unit: '个', unit_en: 'pieces' },
  groups: [
    {
      items: [
        { name: '全蛋', grams: 50, egg: 'whole' },
        { name: '蛋黄', grams: 17, egg: 'yolk' },
        { name: '低筋面粉', grams: 100 },
      ],
    },
  ],
  bake: [{ tempC: 170, time: '20 分钟', time_en: '20 min' }],
  steps: ['拌匀后烘烤。'],
  steps_en: ['Mix and bake.'],
};

export const rectCake: Recipe = {
  ...base,
  title: '长方形蛋糕测试',
  title_en: 'Rectangle Cake Test',
  category: '蛋糕',
  basis: { type: 'rect', length: 20, width: 10 },
  groups: [{ items: [{ name: '黄油', grams: 100 }, { name: '低筋面粉', grams: 100 }] }],
  bake: [{ tempC: 170, time: '30 分钟', time_en: '30 min' }],
  steps: ['拌匀后烘烤。'],
  steps_en: ['Mix and bake.'],
};

export const loafBread: Recipe = {
  ...base,
  title: '吐司测试',
  title_en: 'Loaf Test',
  category: '吐司',
  basis: { type: 'loaf', capacity: 450 },
  groups: [{ items: [{ name: '高筋面粉', grams: 270 }, { name: '水', grams: 180 }] }],
  bake: [{ tempC: 180, time: '35 分钟', time_en: '35 min' }],
  steps: ['揉面发酵后烘烤。'],
  steps_en: ['Knead, proof and bake.'],
};

export const steamedBuns = {
  ...base,
  title: '馒头测试',
  title_en: 'Steamed Bun Test',
  category: '其他',
  basis: { type: 'count', count: 8, unit: '个', unit_en: 'buns' },
  groups: [{ items: [{ name: '中筋面粉', grams: 300 }, { name: '水', grams: 160 }] }],
  steam: [
    { time: '15 分钟', time_en: '15 min', note: '上汽后大火蒸', note_en: 'over high heat once steaming' },
    { time: '5 分钟', time_en: '5 min', note: '关火焖', note_en: 'heat off, lid on' },
  ],
  steps: ['揉面发酵后上锅蒸。'],
  steps_en: ['Knead, proof and steam.'],
} satisfies Recipe;

export const noHeat = {
  ...base,
  title: '免烤测试',
  title_en: 'No-Bake Test',
  category: '其他',
  basis: { type: 'count', count: 4, unit: '杯', unit_en: 'cups' },
  groups: [{ items: [{ name: '淡奶油', grams: 200 }, { name: '细砂糖', grams: 20 }] }],
  steps: ['打发后冷藏。'],
  steps_en: ['Whip and chill.'],
} satisfies Recipe;

export const microwaveMochi = {
  ...base,
  title: '微波麻薯测试',
  title_en: 'Microwave Mochi Test',
  category: '其他',
  basis: { type: 'count', count: 12, unit: '个', unit_en: 'mochi' },
  groups: [{ items: [{ name: '玉米淀粉', grams: 30 }, { name: '牛奶', grams: 100 }] }],
  microwave: [{ time: '2 分钟', time_en: '2 min', note: '高火', note_en: 'on high' }],
  steps: ['拌匀后微波加热。'],
  steps_en: ['Mix and microwave.'],
} satisfies Recipe;
