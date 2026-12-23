import { z } from 'astro/zod';
import { hasChinese } from './cjk';
import { englishName } from './names';

export const CATEGORIES = ['蛋糕', '吐司', '饼干', '其他'] as const;

const pos = () => z.number().positive();

const basisSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('round'), size: pos(), unit: z.enum(['寸', 'cm']) }),
  z.strictObject({ type: z.literal('square'), size: pos(), unit: z.enum(['寸', 'cm']) }),
  z.strictObject({ type: z.literal('rect'), length: pos(), width: pos() }),
  z.strictObject({ type: z.literal('loaf'), capacity: pos() }),
  z.strictObject({ type: z.literal('count'), count: pos().int(), unit: z.string().min(1), unit_en: z.string().min(1) }),
]);

const ingredientSchema = z
  .strictObject({
    name: z.string().min(1),
    grams: pos().optional(),
    text: z.string().min(1).optional(),
    brand: z.string().optional(),
    egg: z.enum(['whole', 'yolk', 'white']).optional(),
    note: z.string().optional(),
    text_en: z.string().min(1).optional(),
    brand_en: z.string().min(1).optional(),
    note_en: z.string().min(1).optional(),
  })
  .refine((i) => i.grams !== undefined || i.text !== undefined, {
    message: '每样材料要有克数（grams）或文字（text）',
  })
  .refine((i) => i.egg === undefined || i.grams !== undefined, {
    message: '蛋类材料必须有克数（grams）',
  })
  .superRefine((i, ctx) => {
    if (i.text !== undefined && i.text_en === undefined) {
      ctx.addIssue({ code: 'custom', path: ['text_en'], message: `材料「${i.name}」写了 text 就要写 text_en` });
    }
    if (i.note !== undefined && i.note_en === undefined) {
      ctx.addIssue({ code: 'custom', path: ['note_en'], message: `材料「${i.name}」写了 note 就要写 note_en` });
    }
    if (i.brand !== undefined && hasChinese(i.brand) && i.brand_en === undefined) {
      ctx.addIssue({ code: 'custom', path: ['brand_en'], message: `材料「${i.name}」的 brand 里有中文，要写 brand_en` });
    }
    if (englishName(i.name) === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['name'],
        message: `材料「${i.name}」没有英文名：请在 src/data/ingredients-en.ts 里加上`,
      });
    }
  });

const groupSchema = z
  .strictObject({
    name: z.string().optional(),
    name_en: z.string().min(1).optional(),
    items: z.array(ingredientSchema).min(1),
  })
  .superRefine((g, ctx) => {
    if (g.name !== undefined && g.name_en === undefined) {
      ctx.addIssue({ code: 'custom', path: ['name_en'], message: `分组「${g.name}」写了 name 就要写 name_en` });
    }
  });

const bakeStageSchema = z
  .strictObject({
    tempC: pos().optional(),
    topC: pos().optional(),
    bottomC: pos().optional(),
    time: z.string().min(1),
    time_en: z.string().min(1),
    note: z.string().optional(),
    note_en: z.string().min(1).optional(),
  })
  .refine((s) => (s.topC === undefined) === (s.bottomC === undefined), {
    message: '上火（topC）和下火（bottomC）要么都写，要么都不写',
  })
  .refine((s) => (s.tempC !== undefined) !== (s.topC !== undefined), {
    message: '温度要写 tempC，或者同时写 topC 和 bottomC，二选一',
  })
  .refine((s) => s.note === undefined || s.note_en !== undefined, {
    message: '写了 note 就要写 note_en',
    path: ['note_en'],
  });

/** 蒸、微波的阶段：只写时间和说明，不写温度。 */
const timedStageSchema = z
  .strictObject({
    time: z.string().min(1),
    time_en: z.string().min(1),
    note: z.string().optional(),
    note_en: z.string().min(1).optional(),
  })
  .refine((s) => s.note === undefined || s.note_en !== undefined, {
    message: '写了 note 就要写 note_en',
    path: ['note_en'],
  });

const sourceSchema = z
  .strictObject({
    platform: z.string().optional(),
    platform_en: z.string().min(1).optional(),
    author: z.string().optional(),
    url: z.url({ protocol: /^https?$/ }).optional(),
  })
  .refine((s) => s.platform === undefined || !hasChinese(s.platform) || s.platform_en !== undefined, {
    message: 'platform 里有中文，要写 platform_en',
    path: ['platform_en'],
  });

export const recipeSchema = z
  .strictObject({
    title: z.string().min(1),
    title_en: z.string().min(1),
    category: z.enum(CATEGORIES),
    draft: z.boolean().default(false),
    added: z.coerce.date(),
    basis: basisSchema,
    source: sourceSchema.optional(),
    groups: z.array(groupSchema).min(1),
    // 烤箱写 bake，蒸写 steam，微波炉写 microwave；不用火（免烤甜品等）都不写
    bake: z.array(bakeStageSchema).min(1).optional(),
    steam: z.array(timedStageSchema).min(1).optional(),
    microwave: z.array(timedStageSchema).min(1).optional(),
    steps: z.array(z.string().min(1)).min(1),
    steps_en: z.array(z.string().min(1)).min(1),
    notes: z.string().optional(),
    notes_en: z.string().min(1).optional(),
  })
  .superRefine((r, ctx) => {
    if (r.steps_en.length !== r.steps.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['steps_en'],
        message: `steps_en 要和 steps 一样多（${r.steps_en.length} 条 vs ${r.steps.length} 条）`,
      });
    }
    if ([r.bake, r.steam, r.microwave].filter((m) => m !== undefined).length > 1) {
      ctx.addIssue({ code: 'custom', path: ['steam'], message: 'bake、steam、microwave 只能写一个' });
    }
    if (r.notes !== undefined && r.notes_en === undefined) {
      ctx.addIssue({ code: 'custom', path: ['notes_en'], message: '写了 notes 就要写 notes_en' });
    }
  });

export type Recipe = z.output<typeof recipeSchema>;
export type IngredientGroup = Recipe['groups'][number];
export type Ingredient = IngredientGroup['items'][number];
export type Basis = Recipe['basis'];
export type BakeStage = NonNullable<Recipe['bake']>[number];
/** 蒸和微波共用的阶段：时间 + 说明。 */
export type TimedStage = NonNullable<Recipe['steam']>[number];
export type Category = (typeof CATEGORIES)[number];
export type SizeUnit = '寸' | 'cm';
export type EggType = 'whole' | 'yolk' | 'white';
