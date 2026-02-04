import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

async function writeAndShareNative(filename: string, bytes: Uint8Array, mimeType: string): Promise<void> {
  const res = await Filesystem.writeFile({
    path: filename,
    directory: Directory.Documents,
    data: toBase64(bytes)
  });
  await Share.share({ title: filename, url: res.uri, text: mimeType });
}

export async function saveTextAsFile(filename: string, text: string, mimeType: string): Promise<void> {
  const bytes = new TextEncoder().encode(text);
  if (Capacitor.isNativePlatform()) {
    await writeAndShareNative(filename, bytes, mimeType);
    return;
  }
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

