/* 반짝반짝 한글 놀이 — 최소 네트워크 우선 서비스 워커 (루트 범위 /hangul_play/)
 * 온라인일 때는 항상 최신 파일을 받아오고(업데이트 즉시 반영),
 * 오프라인일 때만 마지막으로 받아 둔 사본을 보여 줍니다.
 * 이 사이트의 /dictation/ (반짝 받아쓰기)은 자체 서비스 워커가 맡으므로 여기서는 손대지 않고,
 * 캐시 정리도 hangul-play-* 캐시만 합니다. */
var CACHE = 'hangul-play-v3';

self.addEventListener('install', function (e) {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('hangul-play-') === 0 && k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return; // 폰트 CDN 등 외부 요청은 그대로 통과
  if (url.pathname.indexOf('/dictation/') !== -1) return; // 받아쓰기 앱은 자체 서비스 워커가 관리

  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
