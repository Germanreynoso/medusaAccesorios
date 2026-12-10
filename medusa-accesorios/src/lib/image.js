// Achica la foto en el navegador antes de subirla: las fotos de teléfono pesan varios MB.
export const resizeImage = async (file, maxSide = 1400, quality = 0.82) => {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    // Si no se pudo convertir o no mejora, se sube el original.
    if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) {
      return { blob: file, extension: file.name.split('.').pop() || 'jpg' };
    }
    return { blob, extension: 'webp' };
  } catch {
    return { blob: file, extension: file.name.split('.').pop() || 'jpg' };
  }
};

// Ruta dentro del bucket a partir de la URL pública, o null si la imagen no es del bucket.
export const storagePathFromUrl = (url) => {
  const marker = '/product-images/';
  const index = String(url ?? '').indexOf(marker);
  return index === -1 ? null : decodeURIComponent(url.slice(index + marker.length).split('?')[0]);
};
