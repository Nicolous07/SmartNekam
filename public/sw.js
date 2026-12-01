/* SmartNekam service worker: push notifications, fast static assets and offline media. */
const STATIC_CACHE = 'smartnekam-static-v2';
const AUTO_MEDIA_CACHE = 'smartnekam-auto-media-v1';
const OFFLINE_CONTENT_CACHE = 'smartnekam-offline-content-v1';
const OFFLINE_PAGE = '/offline.html';
const SAVED_CONTENT_PREFIX = '/_smartnekam_offline/';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(STATIC_CACHE);
    await cache.addAll([OFFLINE_PAGE, '/manifest.webmanifest']);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith('smartnekam-static-') && key !== STATIC_CACHE)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function serveSavedContent(request, url) {
  const cache = await caches.open(OFFLINE_CONTENT_CACHE);
  const key = new Request(url.origin + url.pathname);
  const saved = await cache.match(key);
  if (!saved) {
    return new Response('Maudhui haya hayajahifadhiwa kwenye kifaa hiki.', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const range = request.headers.get('range');
  if (!range) return saved;

  const data = await saved.arrayBuffer();
  const match = /^bytes=(\d+)-(\d*)$/.exec(range);
  if (!match) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + data.byteLength } });
  }

  const start = Number(match[1]);
  const requestedEnd = match[2] ? Number(match[2]) : data.byteLength - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(requestedEnd)
    || start < 0 || start >= data.byteLength || requestedEnd < start) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + data.byteLength } });
  }

  const end = Math.min(requestedEnd, data.byteLength - 1);
  const headers = new Headers(saved.headers);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + data.byteLength);
  headers.set('Content-Length', String(end - start + 1));
  headers.delete('Content-Encoding');
  headers.delete('Content-Disposition');
  return new Response(data.slice(start, end + 1), { status: 206, headers });
}

function shouldCacheAutomatically(request, url) {
  if (request.headers.has('range') || url.search) return false;
  if (url.origin === self.location.origin) {
    return url.pathname.startsWith('/images/')
      || url.pathname.startsWith('/icons/')
      || url.pathname === '/favicon.ico'
      || url.pathname === '/apple-touch-icon.png';
  }
  return url.hostname.endsWith('.supabase.co')
    && url.pathname.includes('/storage/v1/object/public/');
}

function cacheableMediaResponse(response) {
  if (!response || response.status !== 200 || response.type === 'opaque') return false;
  const type = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const length = Number(response.headers.get('content-length') || 0);
  if (!length || length > 16 * 1024 * 1024) return false;
  return type.startsWith('image/') || type.startsWith('video/') || type.startsWith('audio/') || type === 'application/pdf';
}

function cacheStaticAsset(request) {
  return caches.open(STATIC_CACHE).then(async (cache) => {
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type !== 'opaque') await cache.put(request, response.clone());
    return response;
  });
}

function cacheMediaOnRead(request, event) {
  const cachePromise = caches.open(AUTO_MEDIA_CACHE);
  const updatePromise = fetch(request).then(async (response) => {
    if (cacheableMediaResponse(response)) {
      const cache = await cachePromise;
      await cache.put(request, response.clone());
      const keys = await cache.keys();
      while (keys.length > 60) await cache.delete(keys.shift());
    }
    return response;
  });
  event.waitUntil(updatePromise.then(() => undefined).catch(() => undefined));
  return cachePromise.then(async (cache) => {
    const cached = await cache.match(request);
    return cached || updatePromise;
  });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin && url.pathname.startsWith(SAVED_CONTENT_PREFIX)) {
    event.respondWith(serveSavedContent(request, url));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_PAGE)));
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith('/_next/static/')) {
    event.respondWith(cacheStaticAsset(request));
    return;
  }

  if (shouldCacheAutomatically(request, url)) event.respondWith(cacheMediaOnRead(request, event));
});

/* Existing SmartNekam Web Push handlers. */
self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = { body: event.data ? event.data.text() : '' }
  }

  const title = typeof payload.title === 'string' && payload.title.trim() ? payload.title : 'SmartNekam'
  const isIncomingCall = payload.notificationType === 'call'
  const href = typeof payload.href === 'string' && payload.href.startsWith('/') && !payload.href.startsWith('//') ? payload.href : '/notifications'
  const callSignalId = typeof payload.callSignalId === 'string' ? payload.callSignalId : ''
  const conversationId = typeof payload.conversationId === 'string' ? payload.conversationId : ''
  const callerId = typeof payload.callerId === 'string' ? payload.callerId : ''

  const options = {
    body: typeof payload.body === 'string' ? payload.body : 'Una taarifa mpya kwenye SmartNekam.',
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: isIncomingCall
      ? 'smartnekam-call-' + (callSignalId || conversationId || payload.id || 'incoming')
      : (typeof payload.id === 'string' ? 'smartnekam-' + payload.id : 'smartnekam-notification'),
    renotify: isIncomingCall,
    requireInteraction: isIncomingCall,
    vibrate: isIncomingCall ? [300, 100, 300, 100, 600] : [100],
    actions: isIncomingCall ? [
      { action: 'answer', title: 'Pokea' },
      { action: 'reject', title: 'Kata' },
    ] : [],
    data: { href, isIncomingCall, callSignalId, conversationId, callerId },
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  const data = event.notification.data || {}
  const isIncomingCall = data.isIncomingCall === true
  const href = typeof data.href === 'string' && data.href.startsWith('/') && !data.href.startsWith('//') ? data.href : '/notifications'
  const destinationUrl = new URL(href, self.location.origin)

  if (isIncomingCall && (event.action === 'answer' || event.action === 'reject')) {
    destinationUrl.searchParams.set('tab', 'chats')
    if (typeof data.conversationId === 'string' && data.conversationId) destinationUrl.searchParams.set('conversation', data.conversationId)
    destinationUrl.searchParams.set('callAction', event.action)
    if (typeof data.callSignalId === 'string' && data.callSignalId) destinationUrl.searchParams.set('callSignalId', data.callSignalId)
    if (typeof data.callerId === 'string' && data.callerId) destinationUrl.searchParams.set('callerId', data.callerId)
  } else if (!isIncomingCall) {
    event.notification.close()
  }

  event.waitUntil((async () => {
    const destination = destinationUrl.href
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin) && 'focus' in client) {
        await client.navigate(destination)
        return client.focus()
      }
    }
    if (self.clients.openWindow) return self.clients.openWindow(destination)
    return undefined
  })())
})

self.addEventListener('message', (event) => {
  const data = event.data
  if (!data || data.type !== 'SMARTNEKAM_CALL_RESOLVED') return
  const callSignalId = typeof data.callSignalId === 'string' ? data.callSignalId : ''
  const conversationId = typeof data.conversationId === 'string' ? data.conversationId : ''
  event.waitUntil(self.registration.getNotifications().then((notifications) => {
    for (const notification of notifications) {
      const noticeData = notification.data || {}
      const matchesSignal = callSignalId && noticeData.callSignalId === callSignalId
      const matchesConversation = !callSignalId && conversationId && noticeData.conversationId === conversationId
      if (matchesSignal || matchesConversation) notification.close()
    }
  }))
})
