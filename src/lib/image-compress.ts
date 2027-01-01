import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

import type { UploadImageFile } from '@/lib/api';

interface CompressOptions {
  maxWidth: number;
  quality?: number;
  filePrefix?: string;
}

export async function compressImageForUpload(
  asset: {
    uri: string;
    width?: number;
    fileName?: string | null;
    mimeType?: string | null;
    file?: File;
  },
  options: CompressOptions
): Promise<UploadImageFile> {
  const { maxWidth, quality = 0.75, filePrefix = 'image' } = options;

  // On web, if a File object is already small enough, use it directly
  if (Platform.OS === 'web' && asset.file && asset.file.size <= 1.8 * 1024 * 1024) {
    return {
      uri: asset.uri,
      name: asset.fileName ?? `${filePrefix}-${Date.now()}.jpg`,
      type: asset.mimeType ?? 'image/jpeg',
      webFile: asset.file,
    };
  }

  const context = ImageManipulator.manipulate(asset.uri);
  if (!asset.width || asset.width > maxWidth) {
    context.resize({ width: maxWidth });
  }

  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    compress: quality,
    format: SaveFormat.JPEG,
  });

  const fileName = `${filePrefix}-${Date.now()}.jpg`;

  if (Platform.OS === 'web') {
    const resp = await fetch(saved.uri);
    const blob = await resp.blob();
    const webFile = new File([blob], fileName, { type: 'image/jpeg' });
    return {
      uri: saved.uri,
      name: fileName,
      type: 'image/jpeg',
      webFile,
    };
  }

  return {
    uri: saved.uri,
    name: fileName,
    type: 'image/jpeg',
  };
}
