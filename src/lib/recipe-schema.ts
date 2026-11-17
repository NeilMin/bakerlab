import { z } from 'astro/zod';

export const CATEGORIES = ['蛋糕', '吐司', '饼干', '其他'] as const;

const pos = () => z.number().positive();

const basisSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('round'), size: pos(), unit: z.enum(['寸', 'cm']) }),
  z.object({ type: z.literal('square'), size: pos(), unit: z.enum(['寸', 'cm']) }),
  z.object({ type: z.literal('rect'), length: pos(), width: pos() }),
  z.object({ type: z.literal('loaf'), capacity: pos() }),
  z.object({ type: z.literal('count'), count: pos().int(), unit: z.string().min(1) }),
]);

const ingredientSchema = z
  .object({
    name: z.string().min(1),
    grams: pos().optional(),
    text: z.string().min(1).optional(),
    brand: z.string().optional(),
    egg: z.enum(['whole', 'yolk', 'white']).optional(),
    note: z.string().optional(),
  })
  .refine((i) => i.grams !== undefined || i.text !== undefined, {
    message: '每样材料要有克数（grams）或文字（text）',
  })
  .refine((i) => i.egg === undefined || i.grams !== undefined, {
    message: '蛋类材料必须有克数（grams）',
  });

const groupSchema = z.object({
  name: z.string().optional(),
  items: z.array(ingredientSchema).min(1),
});

const bakeStageSchema = z
  .object({
    tempC: pos().optional(),
    topC: pos().optional(),
    bottomC: pos().optional(),
    time: z.string().min(1),
    note: z.string().optional(),
  })
  .refine((s) => (s.topC === undefined) === (s.bottomC === undefined), {
    message: '上火（topC）和下火（bottomC）要么都写，要么都不写',
  })
  .refine((s) => (s.tempC !== undefined) !== (s.topC !== undefined), {
    message: '温度要写 tempC，或者同时写 topC 和 bottomC，二选一',
  });

export const recipeSchema = z.object({
  title: z.string().min(1),
  category: z.enum(CATEGORIES),
  draft: z.boolean().default(false),
  added: z.coerce.date(),
  basis: basisSchema,
  source: z
    .object({
      platform: z.string().optional(),
      author: z.string().optional(),
      url: z.url({ protocol: /^https?$/ }).optional(),
    })
    .optional(),
  groups: z.array(groupSchema).min(1),
  bake: z.array(bakeStageSchema).min(1),
  steps: z.array(z.string().min(1)).min(1),
  notes: z.string().optional(),
});

export type Recipe = z.output<typeof recipeSchema>;
export type IngredientGroup = Recipe['groups'][number];
export type Ingredient = IngredientGroup['items'][number];
export type Basis = Recipe['basis'];
export type BakeStage = Recipe['bake'][number];
export type Category = (typeof CATEGORIES)[number];
export type SizeUnit = '寸' | 'cm';
export type EggType = 'whole' | 'yolk' | 'white';
