/**
 * Compresses an image file in the browser and returns a compact Base64 Data URL.
 * Automatically keeps dimensions around 160x160 for super crisp avatars with tiny byte size.
 */
export async function compressImageToBase64(file: File, maxSize = 160, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      reject(new Error('Lütfen geçerli bir görsel dosyası seçin (PNG, JPG, WEBP).'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Calculate aspect ratio square crop / scale
        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }

        // Draw centered square crop
        const minDim = Math.min(img.width, img.height);
        const startX = (img.width - minDim) / 2;
        const startY = (img.height - minDim) / 2;

        canvas.width = maxSize;
        canvas.height = maxSize;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }

        // Smooth rendering
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, startX, startY, minDim, minDim, 0, 0, maxSize, maxSize);

        // Convert to WebP or JPEG base64
        try {
          const dataUrl = canvas.toDataURL('image/webp', quality);
          resolve(dataUrl);
        } catch {
          const fallbackUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(fallbackUrl);
        }
      };

      img.onerror = () => reject(new Error('Görsel yüklenirken bir hata oluştu.'));
      img.src = e.target?.result as string;
    };

    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Checks if avatar string is a custom image (Base64 or URL) vs text emoji
 */
export function isCustomAvatarImage(avatarStr: string | null | undefined): boolean {
  if (!avatarStr) return false;
  return avatarStr.startsWith('data:image/') || avatarStr.startsWith('http://') || avatarStr.startsWith('https://');
}
