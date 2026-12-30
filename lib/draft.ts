/** 쓰다 만 리포트를 이 기기에만 잠시 둔다. 저장하면 지우고, 일주일이 지나도 지운다. */
const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('bava', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('draft');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  try {
    const db = await open();
    return await new Promise<T>((ok, no) => { const q = run(db.transaction('draft', mode).objectStore('draft')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }).finally(() => db.close());
  } catch { return undefined; }
}
export const saveDraft = <T>(key: string, value: T) => store('readwrite', s => s.put({ at: Date.now(), value }, key));
export const dropDraft = (key: string) => store('readwrite', s => s.delete(key));
export async function readDraft<T>(key: string): Promise<T | undefined> {
  const d = await store<{ at: number; value: T }>('readonly', s => s.get(key));
  if (d && Date.now() - d.at > 7 * 864e5) { await dropDraft(key); return undefined; }
  return d?.value;
}
export async function cleanDrafts() {
  for (const k of await store('readonly', s => s.getAllKeys()) ?? []) await readDraft(String(k));
}
