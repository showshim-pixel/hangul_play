/* 반짝 받아쓰기 — 네트워크 우선 서비스 워커 (/hangul_play/dictation/ 범위)
 * 온라인일 때는 항상 최신 파일을 받아오고(업데이트 즉시 반영),
 * 오프라인일 때만 이 서비스 워커가 받아 둔 사본을 보여 줍니다.
 * 캐시는 dictation-play-* 만 읽고 지워서, 같은 사이트의 한글 놀이 캐시(hangul-play-*)와 섞이지 않습니다. */
var CACHE_NAME = "dictation-play-v1";
var PRECACHE = ["./", "./index.html", "./manifest.json", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function (c) {
      return Promise.all(PRECACHE.map(function (u) {
        return c.add(u).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf("dictation-play-") === 0 && k !== CACHE_NAME;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return; // 폰트 CDN 등 외부 요청은 그대로 통과

  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (c) {
          c.put(req, copy).catch(function () {});
        });
      }
      return res;
    }).catch(function () {
      return caches.open(CACHE_NAME).then(function (c) {
        return c.match(req).then(function (hit) {
          if (hit) return hit;
          if (req.mode === "navigate") return c.match("./index.html");
          return Response.error();
        });
      });
    })
  );
});
