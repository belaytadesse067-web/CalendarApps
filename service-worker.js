
/* ==========================================
   MY CALENDAR - SERVICE WORKER
   OFFLINE SUPPORT
========================================== */

const CACHE_NAME = "mycalendar-cache-v1";

const APP_FILES = [
    "./",
    "./index.html",
    "./manifest.json",

    // CSS
    "./css/style.css",

    // JavaScript
    "./js/ethiopian-calendar.js",
    "./js/calendar.js",
    "./js/database.js",
    "./js/app.js",

    // SQL.js
    "./lib/sql-wasm.js",
    "./lib/sql-wasm.wasm",

    // App icon
    "./icons/icon.svg"
];

// ==========================================
// 1. INSTALL SERVICE WORKER
// ==========================================

self.addEventListener("install", function (event) {

    console.log("MyCalendar Service Worker installing...");

    event.waitUntil(

        caches.open(CACHE_NAME).then(function (cache) {

            return cache.addAll(APP_FILES);

        })

    );

    self.skipWaiting();
});

// ==========================================
// 2. ACTIVATE SERVICE WORKER
// ==========================================

self.addEventListener("activate", function (event) {

    console.log("MyCalendar Service Worker activated.");

    event.waitUntil(

        caches.keys().then(function (cacheNames) {

            return Promise.all(

                cacheNames.map(function (cacheName) {

                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }

                })

            );

        })

    );

    self.clients.claim();
});

// ==========================================
// 3. FETCH FILES OFFLINE
// ==========================================

self.addEventListener("fetch", function (event) {

    if (event.request.method !== "GET") {
        return;
    }

    const requestURL = new URL(event.request.url);

    if (requestURL.origin !== self.location.origin) {
        return;
    }

    event.respondWith(

        caches.match(event.request).then(function (cachedResponse) {

            if (cachedResponse) {
                return cachedResponse;
            }

            return fetch(event.request).then(function (networkResponse) {

                if (
                    networkResponse &&
                    networkResponse.status === 200
                ) {

                    const responseCopy = networkResponse.clone();

                    caches.open(CACHE_NAME).then(function (cache) {
                        cache.put(event.request, responseCopy);
                    });
                }

                return networkResponse;
            });

        }).catch(function () {

            if (event.request.mode === "navigate") {
                return caches.match("./index.html");
            }

        })

    );
});

console.log("MyCalendar Service Worker loaded.");
