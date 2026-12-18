export interface CompressionResult {
  file: File;
  originalBytes: number;
  finalBytes: number;
  compressed: boolean;
}

interface CompressImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  minBytes?: number;
  targetMaxBytes?: number;
  outputType?: "image/webp" | "image/jpeg" | "image/png";
  forceOutputType?: boolean;
}

const KB = 1024;
const MB = KB * KB;

function getFileNameWithExtension(fileName: string, extension: string) {
  const baseName = fileName.replace(/\.[^.]+$/, "");
  return `${baseName}.${extension}`;
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function readImageBitmap(file: File): Promise<ImageBitmap | null> {
  if (typeof createImageBitmap !== "function") return null;
  try {
    return await createImageBitmap(file);
  } catch {
    return null;
  }
}

export function formatBytes(bytes: number) {
  if (bytes >= MB) return `${(bytes / MB).toFixed(2)} MB`;
  if (bytes >= KB) return `${(bytes / KB).toFixed(0)} KB`;
  return `${bytes} B`;
}

export function compressionText(result: CompressionResult) {
  if (!result.compressed) return "";

  const saved = result.originalBytes - result.finalBytes;
  const percent = Math.max(1, Math.round((saved / result.originalBytes) * 100));
  return `Dikompresi ${formatBytes(result.originalBytes)} -> ${formatBytes(result.finalBytes)} (-${percent}%)`;
}

export async function compressImageFile(
  file: File,
  options: CompressImageOptions = {}
): Promise<CompressionResult> {
  const defaults = {
    maxWidth: 1440,
    maxHeight: 1440,
    quality: 0.72,
    minBytes: 30 * KB,
    targetMaxBytes: 280 * KB,
    outputType: "image/webp" as const,
    forceOutputType: false,
  };

  const config = { ...defaults, ...options };
  const originalBytes = file.size;

  if (typeof window === "undefined" || typeof document === "undefined") {
    return { file, originalBytes, finalBytes: file.size, compressed: false };
  }

  if (!file.type.startsWith("image/") || file.type === "image/gif") {
    return { file, originalBytes, finalBytes: file.size, compressed: false };
  }

  const forceOutputType = config.forceOutputType && file.type !== config.outputType;

  if (file.size < config.minBytes && !forceOutputType) {
    return { file, originalBytes, finalBytes: file.size, compressed: false };
  }

  const bitmap = await readImageBitmap(file);
  if (!bitmap) {
    return { file, originalBytes, finalBytes: file.size, compressed: false };
  }

  const ratio = Math.min(1, config.maxWidth / bitmap.width, config.maxHeight / bitmap.height);
  const targetWidth = Math.max(1, Math.round(bitmap.width * ratio));
  const targetHeight = Math.max(1, Math.round(bitmap.height * ratio));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return { file, originalBytes, finalBytes: file.size, compressed: false };
  }

  ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
  bitmap.close();

  const outputType = config.outputType;
  let blob = await canvasToBlob(canvas, outputType, config.quality);

  if (blob && blob.size > config.targetMaxBytes && config.quality > 0.58) {
    const secondPass = await canvasToBlob(canvas, outputType, 0.58);
    if (secondPass && secondPass.size < blob.size) {
      blob = secondPass;
    }
  }

  if (blob && blob.size > config.targetMaxBytes * 1.25) {
    const thirdPass = await canvasToBlob(canvas, outputType, 0.46);
    if (thirdPass && thirdPass.size < blob.size) {
      blob = thirdPass;
    }
  }

  if (!blob) {
    return { file, originalBytes, finalBytes: file.size, compressed: false };
  }

  if (!forceOutputType && blob.size >= file.size * 0.97) {
    return { file, originalBytes, finalBytes: file.size, compressed: false };
  }

  const outputExtension =
    outputType === "image/jpeg" ? "jpg" : outputType === "image/png" ? "png" : "webp";

  const compressedFile = new File([blob], getFileNameWithExtension(file.name, outputExtension), {
    type: outputType,
    lastModified: Date.now(),
  });

  return {
    file: compressedFile,
    originalBytes,
    finalBytes: compressedFile.size,
    compressed: true,
  };
}