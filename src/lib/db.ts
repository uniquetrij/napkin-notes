'use server';

// Simple in-memory database
const db: Record<string, { content: string; password?: string }> = {};

export async function getNote(slug: string): Promise<{ content: string | null, hasPassword: boolean }> {
  console.log(`[DB] Getting note for slug: ${slug}`);
  const note = db[slug];
  if (!note) {
    return { content: null, hasPassword: false };
  }
  if (note.password) {
    return { content: null, hasPassword: true };
  }
  return { content: note.content, hasPassword: false };
}

export async function getNoteWithPassword(slug: string, passwordAttempt: string): Promise<string | null> {
    console.log(`[DB] Getting note with password for slug: ${slug}`);
    const note = db[slug];
    if (note && note.password === passwordAttempt) {
        return note.content;
    }
    return null;
}

export async function saveNote(slug: string, content: string, password?: string): Promise<void> {
  console.log(`[DB] Saving note for slug: ${slug}`);
  const existingNote = db[slug] || {};
  db[slug] = { ...existingNote, content };
  if (password) {
      db[slug].password = password;
  }
}

export async function setPassword(slug: string, password?: string): Promise<void> {
    console.log(`[DB] Setting password for slug: ${slug}`);
    if (db[slug]) {
        if(password) {
            db[slug].password = password;
        } else {
            delete db[slug].password;
        }
    } else {
        // Create a new note if it doesn't exist
        db[slug] = { content: '', password };
    }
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