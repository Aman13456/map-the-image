const IMGBB_ENDPOINT = 'https://api.imgbb.com/1/upload';

export async function uploadToImgBB(
  base64DataUrl: string,
  apiKey: string
): Promise<string> {
  const base64 = base64DataUrl.split(',')[1];
  if (!base64) throw new Error('Invalid image data');

  const form = new FormData();
  form.append('key', apiKey);
  form.append('image', base64);

  const res = await fetch(IMGBB_ENDPOINT, { method: 'POST', body: form });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upload failed (${res.status}): ${text}`);
  }

  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || 'Upload failed');

  return json.data.display_url as string;
}
