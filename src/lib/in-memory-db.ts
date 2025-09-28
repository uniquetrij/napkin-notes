// Simple in-memory database for notes
const notes = new Map<string, string>();

export const db = {
  get: (slug: string): string | undefined => {
    return notes.get(slug);
  },
  set: (slug: string, content: string): void => {
    notes.set(slug, content);
  },
  has: (slug: string): boolean => {
    return notes.has(slug);
  }
};
