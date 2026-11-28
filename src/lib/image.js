export function compressImage(file, maxSize = 1200) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Gambar tidak valid'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('Gagal memproses gambar'))),
          'image/webp',
          0.82
        );
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Potong gambar persis seperti preview crop (cover + focus + zoom) → blob persegi.
export function cropImageSquare(src, { focusX = 50, focusY = 50, zoom = 1, size = 256 } = {}) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => reject(new Error('Gambar tidak valid'));
    img.onload = () => {
      const S = size;
      const base = Math.max(S / img.width, S / img.height);
      const dw = img.width * base;
      const dh = img.height * base;
      const ox = -((dw - S) * focusX) / 100;
      const oy = -((dh - S) * focusY) / 100;
      const px = (S * focusX) / 100;
      const py = (S * focusY) / 100;

      const canvas = document.createElement('canvas');
      canvas.width = S;
      canvas.height = S;
      const ctx = canvas.getContext('2d');
      ctx.translate(px, py);
      ctx.scale(zoom, zoom);
      ctx.translate(-px, -py);
      ctx.drawImage(img, ox, oy, dw, dh);

      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Gagal memproses gambar'))),
        'image/webp',
        0.9
      );
    };
    img.src = src;
  });
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}
