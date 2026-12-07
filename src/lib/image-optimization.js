const MAX_IMAGE_BYTES = 100 * 1024;
const MAX_IMAGE_PIXELS = 40_000_000;
const SUPPORTED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const EXTENSION_TYPES = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

export const SUPPORTED_IMAGE_ACCEPT = '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp';

function getImageType(file) {
  const type = file.type?.toLowerCase();
  if (SUPPORTED_IMAGE_TYPES.has(type)) return type;
  if (type) return '';
  const extension = file.name?.split('.').pop()?.toLowerCase();
  return EXTENSION_TYPES[extension] || '';
}

export const isSupportedImageFile = (file) => Boolean(file && getImageType(file));

function loadImage(file) {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file, { imageOrientation: 'from-image' });
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('The selected file is not a readable image.'));
    };
    image.src = objectUrl;
  });
}

function canvasToWebp(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error('This browser could not optimize the image.')),
      'image/webp',
      quality,
    );
  });
}

export async function optimizeImageFile(file, { preserveDimensions = false } = {}) {
  if (!(file instanceof File)) throw new Error('Select a valid image file.');

  const mimeType = getImageType(file);
  if (!mimeType) throw new Error('Use a PNG, JPG, JPEG, or WebP image.');
  if (file.size < MAX_IMAGE_BYTES) {
    return file.type === mimeType ? file : new File([file], file.name, { type: mimeType, lastModified: file.lastModified });
  }

  const image = await loadImage(file);
  const width = image.width || image.naturalWidth;
  const height = image.height || image.naturalHeight;
  if (!width || !height || width * height > MAX_IMAGE_PIXELS) {
    image.close?.();
    throw new Error('This image is too large to optimize safely.');
  }

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) {
    image.close?.();
    throw new Error('This browser could not prepare the image for optimization.');
  }

  const qualities = [0.9, 0.82, 0.74, 0.66, 0.58, 0.5, 0.42, 0.34];
  const scales = preserveDimensions ? [1] : [1, 0.82, 0.67, 0.54, 0.43, 0.34, 0.27, 0.21, 0.16, 0.12];
  let optimizedBlob = null;

  try {
    for (const scale of scales) {
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      for (const quality of qualities) {
        optimizedBlob = await canvasToWebp(canvas, quality);
        if (optimizedBlob.size < MAX_IMAGE_BYTES) {
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
          return new File([optimizedBlob], `${baseName}.webp`, {
            type: 'image/webp',
            lastModified: file.lastModified,
          });
        }
      }
    }
  } finally {
    image.close?.();
    canvas.width = 0;
    canvas.height = 0;
  }

  throw new Error(
    preserveDimensions
      ? 'This image could not be reduced below 100 KB without changing its required dimensions.'
      : 'This image could not be reduced below 100 KB. Choose a smaller image.',
  );
}

export async function imageFileToDataUrl(file, options) {
  const optimizedFile = await optimizeImageFile(file, options);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Unable to read the optimized image.'));
    reader.readAsDataURL(optimizedFile);
  });
}
