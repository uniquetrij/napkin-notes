'use server';

// Simple in-memory database
const db: Record<string, string> = {};

export async function getNote(slug: string): Promise<string | null> {
  console.log(`[DB] Getting note for slug: ${slug}`);
  return db[slug] || null;
}

export async function saveNote(slug: string, content: string): Promise<void> {
  console.log(`[DB] Saving note for slug: ${slug}`);
  db[slug] = content;
}
