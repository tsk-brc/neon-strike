/* NEON STRIKE Service Worker — オフライン対応 (PWA) */
// 上げるとactivateで古いキャッシュを消す。ページやアイコンはネットワークを先に見るので、中身を変えただけなら上げなくてよい
const CACHE = 'neon-strike-v2';
const PRECACHE = ['/', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png'];
// 初めて開いたときはService Workerが動く前にJSを読み込むので、そのJSはキャッシュに入らない。
// index.htmlから拾って入れておかないと、一度開いただけではオフラインで起動しない
const ASSET_URL = /\/assets\/[^"'\s>]+/g;

self.addEventListener('install', (event) => {
  event.waitUntil(precache());
  self.skipWaiting();
});

async function precache() {
  const cache = await caches.open(CACHE);
  // HTTPキャッシュに残った古いindex.htmlを使うと、サーバーから消えた古いJSを取りに行ってインストールが失敗する
  await cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })));
  const html = await (await cache.match('/')).text();
  await cache.addAll([...new Set(html.match(ASSET_URL) ?? [])]);
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // /assets/はファイル名にハッシュが入り、中身が変わると名前も変わるので、キャッシュを先に見てよい
  if (new URL(event.request.url).pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(event));
  } else {
    // 名前の変わらないファイルは、キャッシュを先に見るとデプロイしても古いまま表示されるので、オフラインのときだけキャッシュを返す
    event.respondWith(networkFirst(event));
  }
});

async function cacheFirst(event) {
  const cached = await caches.match(event.request);
  if (cached) return cached;
  const response = await fetch(event.request);
  save(event, response);
  return response;
}

async function networkFirst(event) {
  try {
    const response = await fetch(event.request);
    save(event, response);
    return response;
  } catch (error) {
    const cached = await caches.match(event.request);
    if (cached) return cached;
    // クエリ付きのURLなどはキーが一致しないが、ページはどれも同じindex.htmlなので、それを返す
    if (event.request.mode === 'navigate') {
      const page = await caches.match('/');
      if (page) return page;
    }
    throw error;
  }
}

function save(event, response) {
  // エラーを入れると、サーバーが直った後もキャッシュから返し続ける
  if (!response.ok) return;
  const copy = response.clone();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
}
