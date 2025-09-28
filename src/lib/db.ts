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

export async function renameNote(oldSlug: string, newSlug: string): Promise<{ success: boolean; message?: string }> {
  console.log(`[DB] Renaming note from ${oldSlug} to ${newSlug}`);
  if (db[newSlug] !== undefined) {
    return { success: false, message: 'New slug already exists.' };
  }
  if (db[oldSlug] === undefined) {
    return { success: false, message: 'Note not found.' };
  }
  db[newSlug] = db[oldSlug];
  delete db[oldSlug];
  return { success: true };
}

export async function deleteNote(slug: string): Promise<void> {
  console.log(`[DB] Deleting note for slug: ${slug}`);
  delete db[slug];
}