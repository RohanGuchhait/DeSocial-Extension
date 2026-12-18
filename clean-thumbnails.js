// DeSocial - Clean Video Thumbnails Module
// Replaces clickbait video thumbnails with neutral storyboard video frames

let isCleanThumbnailEnabled = false;
let cleanThumbnailObserver = null;
let cleanThumbnailThrottleTimer = null;
const cleanThumbnailValidFrames = new Set();
const cleanThumbnailInvalidFrames = new Set();
const cleanThumbnailPendingProbes = new Set();

function isCleanThumbnailEligiblePage() {
  const path = window.location.pathname.toLowerCase();
  // Keep original thumbnails on Subscriptions, Channel, and Playlist pages
  if (path.startsWith('/feed/subscriptions')) return false;
  if (path.startsWith('/@') || path.startsWith('/channel/') || path.startsWith('/c/') || path.startsWith('/user/')) return false;
  if (path.startsWith('/playlist')) return false;
  return true;
}

function extractVideoId(str) {
  if (!str) return null;
  const watchMatch = str.match(/(?:[?&]v=|\/watch\?v=|\/shorts\/|\/embed\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (watchMatch && watchMatch[1]) return watchMatch[1];
  const imgMatch = str.match(/\/(?:vi|vi_webp)\/([a-zA-Z0-9_-]{11})\//);
  if (imgMatch && imgMatch[1]) return imgMatch[1];
  return null;
}

function isLiveCard(img) {
  const card = img.closest('ytd-video-renderer, ytd-rich-item-renderer, ytd-compact-video-renderer, ytm-media-item, ytm-compact-video-renderer, ytd-grid-video-renderer, .yt-lockup-view-model');
  if (!card) return false;

  const liveBadge = card.querySelector(
    '.badge-style-type-live-now, ' +
    '[overlay-style="LIVE"], ' +
    '[overlay-style="UPCOMING"], ' +
    '.badge-shape-wiz--thumbnail-live, ' +
    '.badge-shape-wiz--live, ' +
    '.yt-badge-shape--thumbnail-live, ' +
    'ytd-thumbnail-overlay-time-status-renderer[aria-label*="LIVE"], ' +
    'ytd-thumbnail-overlay-time-status-renderer[aria-label*="Live"]'
  );
  if (liveBadge) return true;

  const badges = card.querySelectorAll('.badge-shape-wiz, yt-badge-shape, ytd-badge-supported-renderer, .yt-badge, .badge');
  for (const b of badges) {
    const txt = (b.textContent || '').trim().toUpperCase();
    if (txt === 'LIVE' || txt === 'UPCOMING' || txt === 'PREMIERE') return true;
  }

  const meta = card.querySelector('#metadata-line, .ytm-badge-and-byline-renderer, .media-item-metadata, ytd-video-meta-block');
  if (meta && /watching|waiting|streamed|premiere/i.test(meta.textContent || '')) {
    return true;
  }

  if (/streamed\s+\d+|live\s+now|premieres\s+in/i.test(card.textContent || '')) {
    return true;
  }

  return false;
}

function isPlaylistCardOrPage(img) {
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith('/playlist')) return true;

  if (img.closest(
    'ytd-playlist-video-renderer, ' +
    'ytm-playlist-video-renderer, ' +
    'ytd-playlist-panel-video-renderer, ' +
    'ytm-playlist-panel-video-renderer, ' +
    'ytd-playlist-renderer, ' +
    'ytd-grid-playlist-renderer, ' +
    'ytm-playlist-renderer, ' +
    '#playlist-items, ' +
    'ytd-playlist-panel-renderer, ' +
    'ytm-playlist-panel-renderer, ' +
    '.playlist-video, ' +
    '[is-playlist-video]'
  )) {
    return true;
  }

  const anchor = img.closest('a[href*="list="], a[href*="/playlist"]');
  if (anchor) {
    const href = (anchor.getAttribute('href') || '').toLowerCase();
    if (href.includes('list=')) return true;
  }

  const card = img.closest('ytd-compact-video-renderer, ytm-compact-video-renderer, ytd-video-renderer, ytm-media-item, .yt-lockup-view-model');
  if (card) {
    const cardAnchor = card.querySelector('a[href*="list="], a[href*="/playlist"]');
    if (cardAnchor) return true;
  }

  return false;
}

function applyFrameToImage(img, videoId, frameUrl) {
  img.dataset.desocialCleanThumbnail = videoId;
  img.style.setProperty('content', `url("${frameUrl}")`, 'important');
}

function processCleanThumbnails() {
  if (!isCleanThumbnailEnabled) return;

  if (!isCleanThumbnailEligiblePage()) {
    restoreOriginalThumbnails();
    return;
  }

  const images = document.querySelectorAll(
    'a[href*="watch"] img, ' +
    'a[href*="/shorts/"] img, ' +
    'ytd-rich-item-renderer img, ' +
    'ytd-video-renderer img, ' +
    'ytd-compact-video-renderer img, ' +
    'yt-thumbnail-view-model img, ' +
    'ytd-thumbnail img, ' +
    'a#thumbnail img, ' +
    '.yt-lockup-view-model__content-image img, ' +
    'ytm-media-item img, ' +
    'a.media-item-thumbnail-container img, ' +
    '.video-thumbnail-container-compact img'
  );

  images.forEach((img) => {
    // Skip channel avatars / profile pictures
    if (img.closest('#avatar, #avatar-section, yt-img-shadow#avatar, .channel-avatar, ytm-channel-avatar, #channel-thumbnail, #avatar-link, .yt-spec-avatar-shape, .channel-thumbnail-icon, ytm-profile-icon, .media-channel, a[href^="/@"], a[href^="/channel/"]')) {
      return;
    }

    const anchor = img.closest('a[href*="watch"], a[href*="/shorts/"]');
    let videoId = anchor ? extractVideoId(anchor.getAttribute('href')) : null;

    if (!videoId) {
      const card = img.closest('ytm-media-item, ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ytm-compact-video-renderer, .yt-lockup-view-model');
      if (card) {
        const cardAnchor = card.querySelector('a[href*="watch"], a[href*="/shorts/"]');
        if (cardAnchor) {
          videoId = extractVideoId(cardAnchor.getAttribute('href'));
        }
      }
    }

    if (!videoId) {
      videoId = extractVideoId(img.currentSrc || img.src || img.getAttribute('data-src'));
    }

    if (!videoId) return;

    const frameUrl = `https://i.ytimg.com/vi/${videoId}/hq2.jpg`;

    // Preserve original thumbnails for live streams, past streams, and playlists
    if (isLiveCard(img) || isPlaylistCardOrPage(img)) {
      cleanThumbnailInvalidFrames.add(videoId);
      if (img.style.content) {
        img.style.removeProperty('content');
      }
      delete img.dataset.desocialCleanThumbnail;
      delete img.dataset.desocialCleanFrame;
      return;
    }

    if (cleanThumbnailInvalidFrames.has(videoId)) {
      if (img.style.content) {
        img.style.removeProperty('content');
      }
      delete img.dataset.desocialCleanThumbnail;
      delete img.dataset.desocialCleanFrame;
      return;
    }

    if (cleanThumbnailValidFrames.has(videoId)) {
      if ((img.dataset.desocialCleanThumbnail !== videoId && img.dataset.desocialCleanFrame !== videoId) || !img.style.content) {
        applyFrameToImage(img, videoId, frameUrl);
      }
      return;
    }

    // Avoid duplicate pending probes
    if (cleanThumbnailPendingProbes.has(videoId)) return;
    cleanThumbnailPendingProbes.add(videoId);

    // Probe in-memory first so we don't flash a broken frame on the page
    const probe = new Image();
    probe.onload = () => {
      cleanThumbnailPendingProbes.delete(videoId);
      // YouTube serves a 120x90 placeholder when hq2.jpg does not exist
      if (probe.naturalWidth <= 120 || probe.naturalHeight <= 90) {
        cleanThumbnailInvalidFrames.add(videoId);
        trimSet(cleanThumbnailInvalidFrames);
        if (img.style.content) {
          img.style.removeProperty('content');
        }
        delete img.dataset.desocialCleanThumbnail;
        delete img.dataset.desocialCleanFrame;
        return;
      }

      cleanThumbnailValidFrames.add(videoId);
      trimSet(cleanThumbnailValidFrames);
      if (img.isConnected && isCleanThumbnailEligiblePage() && !isLiveCard(img) && !isPlaylistCardOrPage(img)) {
        applyFrameToImage(img, videoId, frameUrl);
      }
    };

    probe.onerror = () => {
      cleanThumbnailPendingProbes.delete(videoId);
      cleanThumbnailInvalidFrames.add(videoId);
      if (img.style.content) {
        img.style.removeProperty('content');
      }
      delete img.dataset.desocialCleanThumbnail;
      delete img.dataset.desocialCleanFrame;
    };

    probe.src = frameUrl;
  });
}

function trimSet(set, max = 1000) {
  if (set.size <= max) return;
  const excess = set.size - max;
  const iter = set.values();
  for (let i = 0; i < excess; i++) {
    set.delete(iter.next().value);
  }
}

function restoreOriginalThumbnails() {
  const images = document.querySelectorAll('img[data-desocial-clean-thumbnail], img[data-desocial-clean-frame]');
  images.forEach((img) => {
    img.style.removeProperty('content');
    delete img.dataset.desocialCleanThumbnail;
    delete img.dataset.desocialCleanFrame;
  });
}

function updateCleanThumbnailState(enabled) {
  isCleanThumbnailEnabled = enabled;
  if (enabled) {
    processCleanThumbnails();
    if (!cleanThumbnailObserver) {
      cleanThumbnailObserver = new MutationObserver((mutations) => {
        let shouldProcess = false;
        for (const m of mutations) {
          if (m.type === 'childList' && m.addedNodes.length > 0) {
            shouldProcess = true;
            break;
          }
          if (m.type === 'attributes' && (m.attributeName === 'src' || m.attributeName === 'data-src' || m.attributeName === 'href')) {
            shouldProcess = true;
            break;
          }
        }
        if (shouldProcess) {
          if (!cleanThumbnailThrottleTimer) {
            cleanThumbnailThrottleTimer = setTimeout(() => {
              cleanThumbnailThrottleTimer = null;
              processCleanThumbnails();
            }, 100);
          }
        }
      });
      cleanThumbnailObserver.observe(document.body || document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['src', 'data-src', 'href']
      });
    }
  } else {
    if (cleanThumbnailObserver) {
      cleanThumbnailObserver.disconnect();
      cleanThumbnailObserver = null;
    }
    if (cleanThumbnailThrottleTimer) {
      clearTimeout(cleanThumbnailThrottleTimer);
      cleanThumbnailThrottleTimer = null;
    }
    restoreOriginalThumbnails();
  }
}
