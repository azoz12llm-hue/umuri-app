import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import {
  SCHEMA_VERSION,
  type ModuleStorageKey,
  type StorageEnvelope,
} from './types';

const ROOT_DIR = 'umuri';
const WEB_PREFIX = 'umuri_v1_';

const isNative = () => Capacitor.isNativePlatform();

let dirReadyPromise: Promise<void> | null = null;
const writeQueues = new Map<ModuleStorageKey, Promise<void>>();

async function ensureDirectory(): Promise<void> {
  if (!isNative()) return;
  if (!dirReadyPromise) {
    dirReadyPromise = Filesystem.mkdir({
      path: ROOT_DIR,
      directory: Directory.Data,
      recursive: true,
    })
      .then(() => undefined)
      .catch(() => {
        // Directory may already exist
      });
  }
  await dirReadyPromise;
}

function filePath(key: ModuleStorageKey, suffix = ''): string {
  return `${ROOT_DIR}/${key}${suffix}.json`;
}

async function safeDelete(path: string): Promise<void> {
  try {
    await Filesystem.deleteFile({ path, directory: Directory.Data });
  } catch {
    // File does not exist — ignore
  }
}

async function fileExists(path: string): Promise<boolean> {
  try {
    await Filesystem.stat({ path, directory: Directory.Data });
    return true;
  } catch {
    return false;
  }
}

async function readNativeJson<T>(path: string): Promise<StorageEnvelope<T> | null> {
  try {
    const res = await Filesystem.readFile({
      path,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
    const raw = typeof res.data === 'string' ? res.data : '';
    if (!raw.trim()) return null;
    const parsed = JSON.parse(raw) as StorageEnvelope<T>;
    if (parsed && typeof parsed === 'object' && 'data' in parsed) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function readModuleData<T>(
  key: ModuleStorageKey,
  fallback: T
): Promise<T> {
  if (!isNative()) {
    try {
      const raw = window.localStorage.getItem(`${WEB_PREFIX}${key}`);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as StorageEnvelope<T>;
      if (parsed && typeof parsed === 'object' && 'data' in parsed) {
        return { ...fallback, ...parsed.data };
      }
      return fallback;
    } catch {
      return fallback;
    }
  }

  await ensureDirectory();

  const primary = await readNativeJson<T>(filePath(key));
  if (primary) {
    return { ...fallback, ...primary.data };
  }

  // Fallback recovery from .bak.json if primary was corrupted
  const backup = await readNativeJson<T>(filePath(key, '.bak'));
  if (backup) {
    return { ...fallback, ...backup.data };
  }

  return fallback;
}

export function writeModuleData<T>(
  key: ModuleStorageKey,
  data: T
): Promise<void> {
  const prev = writeQueues.get(key) ?? Promise.resolve();

  const next = prev
    .catch(() => undefined)
    .then(async () => {
      const envelope: StorageEnvelope<T> = {
        schemaVersion: SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
        data,
      };
      const serialized = JSON.stringify(envelope);

      if (!isNative()) {
        try {
          window.localStorage.setItem(`${WEB_PREFIX}${key}`, serialized);
        } catch {
          // Ignore quota errors in web preview
        }
        return;
      }

      await ensureDirectory();

      const primaryPath = filePath(key);
      const tmpPath = filePath(key, '.tmp');
      const bakPath = filePath(key, '.bak');

      // 1. Write new content to temp file first
      await Filesystem.writeFile({
        path: tmpPath,
        data: serialized,
        directory: Directory.Data,
        encoding: Encoding.UTF8,
        recursive: true,
      });

      // 2. Preserve current primary as .bak (delete old .bak first so iOS rename never throws)
      if (await fileExists(primaryPath)) {
        await safeDelete(bakPath);
        try {
          await Filesystem.rename({
            from: primaryPath,
            to: bakPath,
            directory: Directory.Data,
            toDirectory: Directory.Data,
          });
        } catch {
          // Fallback if rename fails: remove primary before replacing
          await safeDelete(primaryPath);
        }
      }

      // 3. Ensure primaryPath is clear before atomic rename on iOS APFS
      if (await fileExists(primaryPath)) {
        await safeDelete(primaryPath);
      }

      await Filesystem.rename({
        from: tmpPath,
        to: primaryPath,
        directory: Directory.Data,
        toDirectory: Directory.Data,
      });
    });

  writeQueues.set(key, next);
  return next;
}
