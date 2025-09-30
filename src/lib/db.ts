'use server';

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const NOTES_DIR = path.join(process.cwd(), 'data', 'notes');

// --- Encryption Configuration ---
type EncryptionStrategy = 'PASSWORD' | 'SERVER_KEY' | 'SIMPLE';
const ENCRYPTION_STRATEGY: EncryptionStrategy = (process.env.ENCRYPTION_STRATEGY as EncryptionStrategy) || 'PASSWORD';
const SERVER_ENCRYPTION_KEY = process.env.SERVER_ENCRYPTION_KEY;

// --- Cryptography Constants ---
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const SALT_LENGTH = 64; // Note: We use the `created` timestamp string as a salt, so this is not used for key derivation length.
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;
const PBKDF2_ITERATIONS = 100000;


// Ensure the notes directory exists
if (!fs.existsSync(NOTES_DIR)) {
  fs.mkdirSync(NOTES_DIR, { recursive: true });
}

type Note = {
  content: string; // Can be plaintext, base64, or AES encrypted ciphertext
  cloak: string; // Obfuscated key for password hash
  created: number;
  modified: number;
};

// --- Password Hashing (for cloak) ---
function hashPassword(password: string, salt: string | number): string {
  return crypto.createHash('sha256').update(password + salt).digest('hex');
}

// --- Strategy: PASSWORD (End-to-End Encryption) ---
function getPasswordDerivedKey(password: string, salt: Buffer): Buffer {
    return crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, KEY_LENGTH, 'sha512');
}

function encryptWithPassword(text: string, password: string, salt: Buffer): string {
    if (!password) return text;
    const key = getPasswordDerivedKey(password, salt);
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    // Prefix to identify the content as encrypted
    return 'enc:gcm:' + Buffer.concat([iv, tag, encrypted]).toString('hex');
}

function decryptWithPassword(ciphertext: string, password: string, salt: Buffer): string | null {
    if (!password) return null;
    if (!ciphertext.startsWith('enc:gcm:')) return ciphertext; // It's not encrypted with this method

    try {
        const key = getPasswordDerivedKey(password, salt);
        const buffer = Buffer.from(ciphertext.substring(8), 'hex');
        const iv = buffer.subarray(0, IV_LENGTH);
        const tag = buffer.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
        const encrypted = buffer.subarray(IV_LENGTH + TAG_LENGTH);
        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
        decipher.setAuthTag(tag);
        return decipher.update(encrypted, undefined, 'utf8') + decipher.final('utf8');
    } catch (error) {
        console.error("Decryption with password failed:", error);
        return null;
    }
}


// --- Strategy: SERVER_KEY (Admin-Recoverable Encryption) ---
function encryptWithServerKey(text: string): string {
    if (!SERVER_ENCRYPTION_KEY || SERVER_ENCRYPTION_KEY.length !== 64) {
        console.error("SERVER_ENCRYPTION_KEY is not configured correctly. Storing as plaintext.");
        return text;
    }
    const key = Buffer.from(SERVER_ENCRYPTION_KEY, 'hex');
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return 'enc:srv:' + Buffer.concat([iv, tag, encrypted]).toString('hex');
}

function decryptWithServerKey(ciphertext: string): string | null {
    if (!ciphertext.startsWith('enc:srv:')) return ciphertext; // Not encrypted with this method

    if (!SERVER_ENCRYPTION_KEY || SERVER_ENCRYPTION_KEY.length !== 64) {
        console.error("SERVER_ENCRYPTION_KEY is not configured. Cannot decrypt.");
        return null;
    }
    try {
        const key = Buffer.from(SERVER_ENCRYPTION_KEY, 'hex');
        const buffer = Buffer.from(ciphertext.substring(8), 'hex');
        const iv = buffer.subarray(0, IV_LENGTH);
        const tag = buffer.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
        const encrypted = buffer.subarray(IV_LENGTH + TAG_LENGTH);
        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
        decipher.setAuthTag(tag);
        return decipher.update(encrypted, undefined, 'utf8') + decipher.final('utf8');
    } catch (error) {
        console.error("Decryption with server key failed:", error);
        return null;
    }
}

// --- Strategy: SIMPLE (Base64 Obfuscation) ---
function encryptWithSimple(text: string): string {
    return 'enc:b64:' + Buffer.from(text, 'utf8').toString('base64');
}

function decryptWithSimple(ciphertext: string): string {
    if (!ciphertext.startsWith('enc:b64:')) return ciphertext; // Not obfuscated
    return Buffer.from(ciphertext.substring(8), 'base64').toString('utf8');
}


// --- Unified Encryption/Decryption Dispatchers ---
function encryptContent(content: string, password: string, salt: Buffer): string {
    if (!password) {
        return content;
    }

    if (ENCRYPTION_STRATEGY === 'PASSWORD') {
        return encryptWithPassword(content, password, salt);
    }
    if (ENCRYPTION_STRATEGY === 'SERVER_KEY') {
        return encryptWithServerKey(content);
    }
    if (ENCRYPTION_STRATEGY === 'SIMPLE') {
        return encryptWithSimple(content);
    }
    return content; // No encryption
}

function decryptContent(content: string, password: string, salt: Buffer): string | null {
    if (content.startsWith('enc:gcm:')) {
        return decryptWithPassword(content, password, salt);
    }
    if (content.startsWith('enc:srv:')) {
        return decryptWithServerKey(content);
    }
    if (content.startsWith('enc:b64:')) {
        return decryptWithSimple(content);
    }
    return content; // Plaintext
}


// --- File System Operations ---
function getNotePath(slug: string): string {
  const safeSlug = path.basename(slug);
  return path.join(NOTES_DIR, `${safeSlug}.json`);
}

function readNoteFile(slug: string): Note | null {
  const filePath = getNotePath(slug);
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf-8');
      const note: Note = JSON.parse(data);
      if (!note.created) {
        const stats = fs.statSync(filePath);
        note.created = stats.birthtimeMs;
        note.modified = stats.mtimeMs;
        note.cloak = hashPassword('', note.created.toString());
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

// --- Public API ---
export async function getNote(slug: string): Promise<{ content: string | null, hasPassword: boolean }> {
  console.log(`[DB] Getting note for slug: ${slug}`);
  const note = readNoteFile(slug);
  if (!note) {
    return { content: '', hasPassword: false };
  }
  
  const hasPassword = isPasswordProtected(note);

  if (hasPassword) {
    // For password-protected notes under SERVER_KEY or SIMPLE strategies, we can decrypt without a password.
    if (ENCRYPTION_STRATEGY === 'SERVER_KEY' || ENCRYPTION_STRATEGY === 'SIMPLE') {
        const salt = Buffer.from(note.created.toString());
        const decryptedContent = decryptContent(note.content, 'dummy-password', salt); // Password isn't used for these strategies
        return { content: decryptedContent, hasPassword: true };
    }
    // For PASSWORD strategy, content is protected and requires a password.
    return { content: null, hasPassword: true };
  }
  
  // Note is not password-protected, content should be plaintext.
  return { content: note.content, hasPassword: false };
}

export async function getNoteWithPassword(slug: string, passwordAttempt: string): Promise<string | null> {
    console.log(`[DB] Getting note with password for slug: ${slug}`);
    const note = readNoteFile(slug);
    if (!note) return null;

    if (note.cloak === hashPassword(passwordAttempt, note.created.toString())) {
        const salt = Buffer.from(note.created.toString());
        // For SERVER_KEY and SIMPLE, the password check is for access, but decryption doesn't use the password.
        // For PASSWORD, both access and decryption depend on the password.
        return decryptContent(note.content, passwordAttempt, salt);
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
    
    const salt = Buffer.from(note.created.toString());
    const pass = password !== undefined ? password : '';

    // Only encrypt if a password is set (or was already set).
    if (isPasswordProtected(note)) {
         // The 'pass' here is crucial for PASSWORD strategy, and just a formality for others.
        note.content = encryptContent(content, pass, salt);
    } else {
        note.content = content;
    }

    writeNoteFile(slug, note);
}

export async function setPassword(slug: string, newContent: string, newPassword?: string): Promise<void> {
    console.log(`[DB] Setting password for slug: ${slug}`);
    const now = Date.now();
    let note = readNoteFile(slug);
    const password = newPassword || '';

    if (!note) {
      const created = now;
      const salt = Buffer.from(created.toString());
      const newCloak = hashPassword(password, created.toString());
      const newNote: Note = {
          content: password ? encryptContent(newContent, password, salt) : newContent,
          created: created,
          modified: now,
          cloak: newCloak,
      };
      writeNoteFile(slug, newNote);
      return;
    }
    
    note.modified = now;
    note.cloak = hashPassword(password, note.created.toString());
    const salt = Buffer.from(note.created.toString());
    
    // Always re-encrypt/store the content with the new settings.
    note.content = password ? encryptContent(newContent, password, salt) : newContent;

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
        writeNoteFile(newSlug, note);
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
    
    // We need to decrypt the original content before duplicating it as plaintext
    let contentToCopy = '';
    if (originalContent) {
        contentToCopy = originalContent;
    } else if (isPasswordProtected(originalNote)) {
        // This is tricky. We can't duplicate password-protected content without the password.
        // For SERVER_KEY and SIMPLE, we can decrypt it.
        if (ENCRYPTION_STRATEGY !== 'PASSWORD') {
            const salt = Buffer.from(originalNote.created.toString());
            contentToCopy = decryptContent(originalNote.content, 'dummy', salt) || '';
        } else {
             // For PASSWORD strategy, we can't decrypt, so we duplicate with empty content.
            contentToCopy = "This note was duplicated from a password-protected note. The content could not be decrypted.";
        }
    } else {
        contentToCopy = originalNote.content;
    }


    const now = Date.now();
    const newNote: Note = {
        content: contentToCopy, // The duplicated note starts as plaintext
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
