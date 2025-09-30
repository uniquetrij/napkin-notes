'use server';

import fs from 'fs';
import path from 'path';

const DB_TYPE = process.env.DB_TYPE || 'disk';
const DB_FILE = path.join(process.cwd(), 'db.json');

type Note = {
    content: string;
    password?: string;
};
type Database = Record<string, Note>;

let db: Database = {};

function readFromDisk(): Database {
    try {
        if (fs.existsSync(DB_FILE)) {
            const data = fs.readFileSync(DB_FILE, 'utf-8');
            return JSON.parse(data);
        }
    } catch (error) {
        console.error("Error reading from disk:", error);
    }
    return {};
}

function writeToDisk(data: Database): void {
    try {
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (error) {
        console.error("Error writing to disk:", error);
    }
}

if (DB_TYPE === 'disk') {
    db = readFromDisk();
}

async function getDb(): Promise<Database> {
    if (DB_TYPE === 'disk') {
        return readFromDisk();
    }
    return db;
}

async function updateDb(newDb: Database): Promise<void> {
    db = newDb;
    if (DB_TYPE === 'disk') {
        writeToDisk(db);
    }
}

export async function getNote(slug: string): Promise<{ content: string | null, hasPassword: boolean }> {
  console.log(`[DB] Getting note for slug: ${slug}`);
  const currentDb = await getDb();
  const note = currentDb[slug];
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
    const currentDb = await getDb();
    const note = currentDb[slug];
    if (note && note.password === passwordAttempt) {
        return note.content;
    }
    return null;
}

export async function saveNote(slug: string, content: string): Promise<void> {
    console.log(`[DB] Saving note for slug: ${slug}`);
    const currentDb = await getDb();
    const existingNote = currentDb[slug] || {};
    currentDb[slug] = { ...existingNote, content };
    await updateDb(currentDb);
}

export async function setPassword(slug: string, password?: string): Promise<void> {
    console.log(`[DB] Setting password for slug: ${slug}`);
    const currentDb = await getDb();
    if (currentDb[slug]) {
        if(password) {
            currentDb[slug].password = password;
        } else {
            delete currentDb[slug].password;
        }
    } else {
        // Create a new note if it doesn't exist
        currentDb[slug] = { content: '', password };
    }
    await updateDb(currentDb);
}

export async function renameNote(oldSlug: string, newSlug: string): Promise<{ success: boolean; message?: string }> {
  console.log(`[DB] Renaming note from ${oldSlug} to ${newSlug}`);
  const currentDb = await getDb();
  if (currentDb[newSlug] !== undefined) {
    return { success: false, message: 'New slug already exists.' };
  }
  if (currentDb[oldSlug] === undefined) {
    return { success: false, message: 'Note not found.' };
  }
  currentDb[newSlug] = currentDb[oldSlug];
  delete currentDb[oldSlug];
  await updateDb(currentDb);
  return { success: true };
}

export async function deleteNote(slug: string): Promise<void> {
  console.log(`[DB] Deleting note for slug: ${slug}`);
  const currentDb = await getDb();
  delete currentDb[slug];
  await updateDb(currentDb);
}
