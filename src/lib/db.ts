'use server';

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const NOTES_DIR = path.join(process.cwd(), 'data', 'notes');

// Ensure the notes directory exists
if (!fs.existsSync(NOTES_DIR)) {
  fs.mkdirSync(NOTES_DIR, { recursive: true });
}

type Note = {
  content: string;
  cloak: string; // Obfuscated key for password hash
  created: number;
  modified: number;
};

function hashPassword(password: string, salt: string | number): string {
  return crypto.createHash('sha256').update(password + salt).digest('hex');
}

function getNotePath(slug: string): string {
  // Basic sanitization to prevent directory traversal
  const safeSlug = path.basename(slug);
  return path.join(NOTES_DIR, `${safeSlug}.json`);
}

function readNoteFile(slug: string): Note | null {
  const filePath = getNotePath(slug);
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf-8');
      const note = JSON.parse(data);
      // Backwards compatibility for notes without timestamps
      if (!note.created) {
        const stats = fs.statSync(filePath);
        note.created = stats.birthtimeMs;
        note.modified = stats.mtimeMs;
      }
      return note;
    }
  } catch (error) {
    console.error(`Error reading note file for slug "${slug}":`, error);
  }
  return null;
}

function writeNoteFile(slug: string, note: Note): void {
  const filePath = getNotePath(slug);
  try {
    fs.writeFileSync(filePath, JSON.stringify(note, null, 2), 'utf-8');
  } catch (error) {
    console.error(`Error writing note file for slug "${slug}":`, error);
  }
}

export async function getNote(slug: string): Promise<{ content: string | null, hasPassword: boolean }> {
  console.log(`[DB] Getting note for slug: ${slug}`);
  const note = readNoteFile(slug);
  if (!note) {
    // For a new note, content is empty and it has no password.
    return { content: '', hasPassword: false };
  }
  
  const hasPassword = note.cloak !== hashPassword('', note.created);

  if (hasPassword) {
    return { content: null, hasPassword: true };
  }
  
  return { content: note.content, hasPassword: false };
}

export async function getNoteWithPassword(slug: string, passwordAttempt: string): Promise<string | null> {
    console.log(`[DB] Getting note with password for slug: ${slug}`);
    const note = readNoteFile(slug);
    if (note && note.cloak === hashPassword(passwordAttempt, note.created)) {
        return note.content;
    }
    return null;
}

export async function saveNote(slug: string, content: string): Promise<void> {
    console.log(`[DB] Saving note for slug: ${slug}`);
    const now = Date.now();
    let note = readNoteFile(slug);
    
    if (!note) {
        note = {
            content: '',
            created: now,
            modified: now,
            cloak: hashPassword('', now),
        }
    }

    note.content = content;
    note.modified = now;
    writeNoteFile(slug, note);
}

export async function setPassword(slug: string, password?: string): Promise<void> {
    console.log(`[DB] Setting password for slug: ${slug}`);
    const now = Date.now();
    let note = readNoteFile(slug);

    if (!note) {
        note = {
            content: '',
            created: now,
            modified: now,
            cloak: hashPassword(password || '', now),
        }
    } else {
       note.cloak = hashPassword(password || '', note.created);
       note.modified = now;
    }
    
    writeNoteFile(slug, note);
}

export async function renameNote(oldSlug: string, newSlug: string): Promise<{ success: boolean; message?: string }> {
  console.log(`[DB] Renaming note from ${oldSlug} to ${newSlug}`);
  const oldPath = getNotePath(oldSlug);
  const newPath = getNotePath(newSlug);

  if (!fs.existsSync(oldPath)) {
    return { success: false, message: 'Note not found.' };
  }
  if (fs.existsSync(newPath)) {
    return { success: false, message: 'New slug already exists.' };
  }
  
  try {
    const note = readNoteFile(oldSlug);
    if (note) {
        note.modified = Date.now();
        // Write to new file path then delete old one. fs.renameSync is simpler but doesn't allow modification.
        fs.writeFileSync(newPath, JSON.stringify(note, null, 2), 'utf-8');
        fs.unlinkSync(oldPath);
        return { success: true };
    }
    return { success: false, message: 'Could not read note to rename.' };
  } catch (error) {
    console.error(`Error renaming note from "${oldSlug}" to "${newSlug}":`, error);
    return { success: false, message: 'An error occurred while renaming the note.' };
  }
}

export async function duplicateNote(originalSlug: string, newSlug: string): Promise<{ success: boolean; message?: string }> {
    console.log(`[DB] Duplicating note from "${originalSlug}" to "${newSlug}"`);
    const originalNote = readNoteFile(originalSlug);
    if (!originalNote) {
        return { success: false, message: 'Original note not found.' };
    }

    const newPath = getNotePath(newSlug);
    if (fs.existsSync(newPath)) {
        return { success: false, message: 'New note name already exists.' };
    }

    const now = Date.now();
    const newNote: Note = {
        content: originalNote.content,
        created: now,
        modified: now,
        cloak: hashPassword('', now), // New notes are not password protected
    };

    writeNoteFile(newSlug, newNote);
    return { success: true };
}


export async function deleteNote(slug: string): Promise<void> {
  console.log(`[DB] Deleting note for slug: ${slug}`);
  const filePath = getNotePath(slug);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (error) {
      console.error(`Error deleting note file for slug "${slug}":`, error);
    }
  }
}
