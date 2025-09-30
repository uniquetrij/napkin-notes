'use server';

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const NOTES_DIR = path.join(process.cwd(), 'data', 'notes');
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const SALT_LENGTH = 64;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;
const PBKDF2_ITERATIONS = 100000;

// Ensure the notes directory exists
if (!fs.existsSync(NOTES_DIR)) {
  fs.mkdirSync(NOTES_DIR, { recursive: true });
}

type Note = {
  content: string; // Can be plaintext or encrypted ciphertext
  cloak: string; // Obfuscated key for password hash
  created: number;
  modified: number;
};

function getKey(password: string, salt: Buffer): Buffer {
    return crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, KEY_LENGTH, 'sha512');
}

function encrypt(text: string, password: string, salt: Buffer): string {
    if (!password) return text;
    const key = getKey(password, salt);
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, encrypted]).toString('hex');
}

function decrypt(ciphertext: string, password: string, salt: Buffer): string | null {
    try {
        if (!password) return ciphertext; // Should not happen if called correctly
        const key = getKey(password, salt);
        const buffer = Buffer.from(ciphertext, 'hex');
        const iv = buffer.subarray(0, IV_LENGTH);
        const tag = buffer.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
        const encrypted = buffer.subarray(IV_LENGTH + TAG_LENGTH);
        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
        decipher.setAuthTag(tag);
        return decipher.update(encrypted, undefined, 'utf8') + decipher.final('utf8');
    } catch (error) {
        console.error("Decryption failed:", error);
        return null;
    }
}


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

function isPasswordProtected(note: Note): boolean {
    return note.cloak !== hashPassword('', note.created.toString());
}

export async function getNote(slug: string): Promise<{ content: string | null, hasPassword: boolean }> {
  console.log(`[DB] Getting note for slug: ${slug}`);
  const note = readNoteFile(slug);
  if (!note) {
    // For a new note, content is empty and it has no password.
    return { content: '', hasPassword: false };
  }
  
  const hasPassword = isPasswordProtected(note);

  if (hasPassword) {
    return { content: null, hasPassword: true };
  }
  
  return { content: note.content, hasPassword: false };
}

export async function getNoteWithPassword(slug: string, passwordAttempt: string): Promise<string | null> {
    console.log(`[DB] Getting note with password for slug: ${slug}`);
    const note = readNoteFile(slug);
    if (note && note.cloak === hashPassword(passwordAttempt, note.created.toString())) {
        if (isPasswordProtected(note)) {
            return decrypt(note.content, passwordAttempt, Buffer.from(note.created.toString()));
        }
        return note.content; // It's not protected, but password was empty and correct
    }
    return null;
}

export async function saveNote(slug: string, content: string, password?: string): Promise<void> {
    console.log(`[DB] Saving note for slug: ${slug}`);
    const now = Date.now();
    let note = readNoteFile(slug);
    
    if (!note) {
        const created = now;
        note = {
            content: '',
            created: created,
            modified: now,
            cloak: hashPassword(password || '', created.toString()),
        }
    }
    
    note.modified = now;

    if (password !== undefined) {
      // If a password is provided during save, it means we are authenticated
      const salt = Buffer.from(note.created.toString());
      if (isPasswordProtected(note)) {
        note.content = encrypt(content, password, salt);
      } else {
        note.content = content;
      }
    } else {
      // Unauthenticated save, assume content is what it should be
      note.content = content;
    }

    writeNoteFile(slug, note);
}

export async function setPassword(slug: string, password?: string): Promise<void> {
    console.log(`[DB] Setting password for slug: ${slug}`);
    const now = Date.now();
    let note = readNoteFile(slug);

    if (!note) {
      // Note doesn't exist, create it.
      const created = now;
      note = {
          content: '',
          created: created,
          modified: now,
          cloak: hashPassword(password || '', created.toString()),
      };
      if (password) {
        note.content = encrypt(note.content, password, Buffer.from(created.toString()));
      }
    } else {
      const salt = Buffer.from(note.created.toString());
      const wasPasswordProtected = isPasswordProtected(note);
      const newPassword = password || '';
      
      let currentContent = note.content;
      // If it was protected, we can't get the content without the old password,
      // which we don't have here. This function is now for setting password on
      // an unlocked note. We assume the content is plaintext.
      // This is a simplification. A real app would need the old pass to decrypt.

      if (password) { // Setting/changing password
        note.content = encrypt(currentContent, newPassword, salt);
      } else { // Removing password
        // If it was protected, we can't decrypt it. This is a flaw.
        // For now, we assume this is only called on an unlocked note.
        note.content = currentContent;
      }
      
      note.cloak = hashPassword(newPassword, note.created.toString());
      note.modified = now;
    }
    
    writeNoteFile(slug, note);
}

export async function renameNote(oldSlug: string, newSlug:string): Promise<{ success: boolean; message?: string }> {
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

export async function duplicateNote(originalSlug: string, newSlug: string, originalContent?: string): Promise<{ success: boolean; message?: string }> {
    console.log(`[DB] Duplicating note from "${originalSlug}" to "${newSlug}"`);
    const originalNote = readNoteFile(originalSlug);
    if (!originalNote) {
        return { success: false, message: 'Original note not found.' };
    }

    const newPath = getNotePath(newSlug);
    if (fs.existsSync(newPath)) {
        return { success: false, message: 'New note name already exists.' };
    }
    
    // If the original note was protected, we need the decrypted content passed in.
    const contentToCopy = originalContent !== undefined ? originalContent : originalNote.content;

    const now = Date.now();
    const newNote: Note = {
        content: contentToCopy,
        created: now,
        modified: now,
        cloak: hashPassword('', now.toString()), // New notes are not password protected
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
