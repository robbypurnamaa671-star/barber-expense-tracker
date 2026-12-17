/**
 * Saves exported files on the device. On Android (Capacitor) files are written to the app's
 * Documents folder and can be shared via the system share sheet. In a browser a normal
 * download is triggered. No network is used either way.
 */
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export const EXPORT_FOLDER = 'BarberExpenseTracker';

export interface SavedFile {
  /** Human-readable location shown to the user. */
  location: string;
  /** Native URI, when saved on a device. */
  uri?: string;
}

export const isNative = () => Capacitor.isNativePlatform();

function browserDownload(filename: string, content: string, mime: string): SavedFile {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { location: `Downloads/${filename}` };
}

export async function saveTextFile(filename: string, content: string, mime: string): Promise<SavedFile> {
  if (!isNative()) return browserDownload(filename, content, mime);
  try {
    const result = await Filesystem.writeFile({
      path: `${EXPORT_FOLDER}/${filename}`,
      data: content,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return { location: `Documents/${EXPORT_FOLDER}/${filename}`, uri: result.uri };
  } catch {
    // Some devices block the public Documents folder; fall back to app-private storage.
    const result = await Filesystem.writeFile({
      path: `${EXPORT_FOLDER}/${filename}`,
      data: content,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return { location: `App storage/${EXPORT_FOLDER}/${filename}`, uri: result.uri };
  }
}

/** Opens the Android share sheet so the user can keep a copy elsewhere (Files, USB, etc). */
export async function shareTextFile(filename: string, content: string, mime: string, title: string): Promise<boolean> {
  if (!isNative()) {
    browserDownload(filename, content, mime);
    return true;
  }
  const { uri } = await Filesystem.writeFile({
    path: filename,
    data: content,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });
  try {
    await Share.share({ title, files: [uri], dialogTitle: title });
    return true;
  } catch {
    // User closed the share sheet.
    return false;
  }
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}
