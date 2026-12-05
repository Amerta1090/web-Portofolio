export function formatBlogDate(date: Date): string {
  return date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export function readingTime(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function slugifyTag(tag: string): string {
  return tag.replace(/\//g, "~");
}

export function blogTagUrl(tag: string): string {
  return `/blog/tag/${slugifyTag(tag)}`;
}
