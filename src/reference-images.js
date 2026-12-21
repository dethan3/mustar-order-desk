const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function validateReferences(files) {
  if (files.length > 3) return '一次最多添加 3 张图片。';
  if (files.some(file => !imageTypes.has(file.type))) return '请使用 JPG、PNG 或 WebP 图片。';
  if (files.some(file => file.size === 0 || file.size > 5 * 1024 * 1024)) return '请选择不超过 5 MB 的有效图片。';
  return '';
}

function openLibrary() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('mustar-references', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('orders');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function accessLibrary(mode, operation) {
  const database = await openLibrary();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('orders', mode);
      const request = operation(transaction.objectStore('orders'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export function saveReferences(id, files) {
  return accessLibrary('readwrite', store => store.put(files, id));
}

export function removeReferences(id) {
  return accessLibrary('readwrite', store => store.delete(id));
}

export async function loadReferences(id) {
  return (await accessLibrary('readonly', store => store.get(id))) || [];
}
