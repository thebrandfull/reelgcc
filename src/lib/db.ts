import { openDB, type DBSchema, type IDBPDatabase, type StoreNames } from 'idb';
import type {
  User,
  Reel,
  Sound,
  Comment,
  Conversation,
  Message,
  AppNotification,
  Story,
} from './types';

// ===== IndexedDB schema =====
// This is the single source of truth for persistence. Every repository
// method goes through here. To migrate to Supabase later, reimplement the
// `repo` object in repo.ts against the Supabase client — the rest of the app
// is agnostic to storage.

interface ReelGccDB extends DBSchema {
  users: { key: string; value: User; indexes: { byUsername: string } };
  reels: { key: string; value: Reel; indexes: { byAuthor: string; byCreated: number } };
  sounds: { key: string; value: Sound };
  comments: { key: string; value: Comment; indexes: { byReel: string } };
  conversations: { key: string; value: Conversation };
  messages: { key: string; value: Message; indexes: { byConversation: string } };
  notifications: { key: string; value: AppNotification; indexes: { byUser: string } };
  stories: { key: string; value: Story; indexes: { byAuthor: string } };
  meta: { key: string; value: { key: string; value: unknown } };
}

const DB_NAME = 'reelgcc';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<ReelGccDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<ReelGccDB>> {
  if (!dbPromise) {
    dbPromise = openDB<ReelGccDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const users = db.createObjectStore('users', { keyPath: 'id' });
        users.createIndex('byUsername', 'username', { unique: true });

        const reels = db.createObjectStore('reels', { keyPath: 'id' });
        reels.createIndex('byAuthor', 'authorId');
        reels.createIndex('byCreated', 'createdAt');

        db.createObjectStore('sounds', { keyPath: 'id' });

        const comments = db.createObjectStore('comments', { keyPath: 'id' });
        comments.createIndex('byReel', 'reelId');

        db.createObjectStore('conversations', { keyPath: 'id' });

        const messages = db.createObjectStore('messages', { keyPath: 'id' });
        messages.createIndex('byConversation', 'conversationId');

        const notifications = db.createObjectStore('notifications', { keyPath: 'id' });
        notifications.createIndex('byUser', 'userId');

        const stories = db.createObjectStore('stories', { keyPath: 'id' });
        stories.createIndex('byAuthor', 'authorId');

        db.createObjectStore('meta', { keyPath: 'key' });
      },
    });
  }
  return dbPromise;
}

// Generic helpers -------------------------------------------------

export async function getAll<T extends StoreNames<ReelGccDB>>(
  store: T
): Promise<ReelGccDB[T]['value'][]> {
  const db = await getDB();
  return db.getAll(store) as Promise<ReelGccDB[T]['value'][]>;
}

export async function get<T extends StoreNames<ReelGccDB>>(
  store: T,
  key: string
): Promise<ReelGccDB[T]['value'] | undefined> {
  const db = await getDB();
  return db.get(store, key) as Promise<ReelGccDB[T]['value'] | undefined>;
}

export async function put<T extends StoreNames<ReelGccDB>>(
  store: T,
  value: ReelGccDB[T]['value']
): Promise<void> {
  const db = await getDB();
  await db.put(store, value);
}

export async function bulkPut<T extends StoreNames<ReelGccDB>>(
  store: T,
  values: ReelGccDB[T]['value'][]
): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(store, 'readwrite');
  await Promise.all(values.map((v) => tx.store.put(v as never)));
  await tx.done;
}

export async function del<T extends StoreNames<ReelGccDB>>(store: T, key: string): Promise<void> {
  const db = await getDB();
  await db.delete(store, key);
}

export async function getAllByIndex<T extends StoreNames<ReelGccDB>>(
  store: T,
  index: string,
  value: IDBValidKey
): Promise<ReelGccDB[T]['value'][]> {
  const db = await getDB();
  // The index name is dynamic here; sidestep idb's strict index-name typing
  // with a narrow local cast while keeping the public signature ergonomic.
  const anyDb = db as unknown as {
    getAllFromIndex(s: string, i: string, v: IDBValidKey): Promise<ReelGccDB[T]['value'][]>;
  };
  return anyDb.getAllFromIndex(store, index, value);
}

export async function getMeta<V = unknown>(key: string): Promise<V | undefined> {
  const row = await get('meta', key);
  return row?.value as V | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await put('meta', { key, value });
}

export async function isSeeded(): Promise<boolean> {
  return (await getMeta<boolean>('seeded')) === true;
}
