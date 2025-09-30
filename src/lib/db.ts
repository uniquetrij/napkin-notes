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
};

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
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
      return JSON.parse(data);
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
  // If cloak has a value, it's password protected.
  if (note.cloak) {
    return { content: null, hasPassword: true };
  }
  // if cloak is an empty string, it's not password protected.
  return { content: note.content, hasPassword: false };
}

export async function getNoteWithPassword(slug: string, passwordAttempt: string): Promise<string | null> {
    console.log(`[DB] Getting note with password for slug: ${slug}`);
    const note = readNoteFile(slug);
    if (note && note.cloak === hashPassword(passwordAttempt)) {
        return note.content;
    }
    return null;
}

export async function saveNote(slug: string, content: string): Promise<void> {
    console.log(`[DB] Saving note for slug: ${slug}`);
    // If note doesn't exist, create it with an empty cloak.
    const note = readNoteFile(slug) || { content: '', cloak: '' };
    note.content = content;
    writeNoteFile(slug, note);
}

export async function setPassword(slug: string, password?: string): Promise<void> {
    console.log(`[DB] Setting password for slug: ${slug}`);
    const note = readNoteFile(slug) || { content: '', cloak: '' };
    if (password) {
        note.cloak = hashPassword(password);
    } else {
        // Instead of deleting, set cloak to empty string for consistency.
        note.cloak = '';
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
    fs.renameSync(oldPath, newPath);
    return { success: true };
  } catch (error) {
    console.error(`Error renaming note from "${oldSlug}" to "${newSlug}":`, error);
    return { success: false, message: 'An error occurred while renaming the note.' };
  }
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
