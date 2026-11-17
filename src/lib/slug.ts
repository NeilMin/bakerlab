const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function assertSlug(id: string): void {
  if (!SLUG.test(id)) {
    throw new Error(`食谱文件名「${id}」只能用小写英文、数字和连字符`);
  }
}
