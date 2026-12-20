export const INDEXNOW_KEY = 'c4d92eb710a349bc982a393962d3a958';
export const INDEXNOW_HOST = 'globaltaxnexus.com';

export async function submitToIndexNow(urlList: string[]): Promise<{ status: number; text: string }> {
  const payload = {
    host: INDEXNOW_HOST,
    key: INDEXNOW_KEY,
    keyLocation: `https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`,
    urlList,
  };

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  const text = await res.text();
  return { status: res.status, text };
}
