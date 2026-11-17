const modules = import.meta.glob<{ default: ImageMetadata }>('/src/assets/recipes/*.{jpg,jpeg,png,webp}', {
  eager: true,
});

const photos = new Map<string, ImageMetadata>();
for (const [path, mod] of Object.entries(modules)) {
  const id = path.split('/').pop()!.replace(/\.[^.]+$/, '');
  photos.set(id, mod.default);
}

export function photoFor(id: string): ImageMetadata | undefined {
  return photos.get(id);
}
