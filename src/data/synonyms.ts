/** 标准名 → 别名。匹配时去掉首尾空格并转小写。 */
export const SYNONYMS: Record<string, readonly string[]> = {
  淡奶油: ['动物淡奶油', '稀奶油', '动物奶油'],
  低筋面粉: ['低粉'],
  高筋面粉: ['高粉'],
  奶油奶酪: ['奶油芝士', 'cream cheese'],
  细砂糖: ['白砂糖'],
};
