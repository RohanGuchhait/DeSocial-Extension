/*
 * DeSocial - YouTube Content Script & Content Blocker Engine (Channels, Videos & Titles)
 *
 * Portions derived from BlockTube (https://github.com/amitbl/blocktube)
 * Copyright (c) amitbl
 *
 * Modified for DeSocial (Chrome Manifest V3, Desktop & Mobile YouTube).
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const api = typeof browser !== 'undefined' ? browser : chrome;

const FILTER_PATH_MAP = {
  // Distractions
  'distractions_shorts': 'css/filters/distractions/shorts.css',
  'distractions_recommendation_basic': 'css/filters/distractions/recommendation-basic.css',
  'distractions_recommendation_advance': 'css/filters/distractions/recommendation-advance.css',
  'distractions_home': 'css/filters/distractions/home.css',
  'distractions_comment': 'css/filters/distractions/comment.css',
  'distractions_live_chat': 'css/filters/distractions/live-chat.css',
  'distractions_posts': 'css/filters/distractions/posts.css',
  'distractions_auto_play': 'css/filters/distractions/auto-play.css',
  'distractions_search_recommendations': 'css/filters/distractions/search-recommendations.css',
  'distractions_search_annoyances': 'css/filters/distractions/search-annoyances.css',
  'others_bottom_navigation': 'css/filters/distractions/bottom-navigation.css',

  // Customization - Channel Page
  'channel_banner': 'css/filters/channel/channel-banner.css',
  'channel_about': 'css/filters/channel/about.css',
  'channel_subscribe': 'css/filters/channel/subscribe.css',

  // Customization - Video Page
  'video_buttons': 'css/filters/video/buttons.css',
  'video_subscribe_and_join': 'css/filters/video/subscribe-and-join.css',
  'video_previous_next': 'css/filters/video/previous-next-play.css',
  'video_description': 'css/filters/video/description.css',

  // Advance Customization
  'advance_search_row': 'css/filters/advance/search-row.css',
  'others_minimalist_basic': 'css/filters/advance/minimalist-basic.css',
  'others_minimalist_advance': 'css/filters/advance/minimalist-advance.css'
};

console.log('[DeSocial] Content script initialized. Registered filters count:', Object.keys(FILTER_PATH_MAP).length);

// inject.js is loaded directly in the MAIN world via manifest.json ("world": "MAIN")
ensureBlockerStyles();

const appliedStyles = new Map();

function applyFilter(key) {
  const existingEl = document.getElementById(`desocial-yt-${key}`);
  if (existingEl && existingEl.isConnected) {
    appliedStyles.set(key, existingEl);
    return;
  }

  const relPath = FILTER_PATH_MAP[key];
  if (!relPath) return;

  const cssUrl = api.runtime.getURL(relPath);

  const linkEl = existingEl || document.createElement('link');
  linkEl.id = `desocial-yt-${key}`;
  linkEl.rel = 'stylesheet';
  linkEl.href = cssUrl;
  linkEl.setAttribute('data-desocial-key', key);

  const parent = document.head || document.documentElement;
  if (parent && !linkEl.isConnected) {
    parent.appendChild(linkEl);
  }
  appliedStyles.set(key, linkEl);
  console.log(`[DeSocial] Applied filter: ${key}`);
}

function removeFilter(key) {
  const existingEl = appliedStyles.get(key) || document.getElementById(`desocial-yt-${key}`);
  if (existingEl && existingEl.parentNode) {
    existingEl.parentNode.removeChild(existingEl);
  }
  appliedStyles.delete(key);
}



// Automatic navigation / redirection (Desktop & Mobile)

let isRedirectSubscriptionsEnabled = false;
let isRedirectChannelVideosEnabled = false;
let lastObservedUrl = window.location.href;
let watcherInterval = null;

function checkRedirects() {
  const path = window.location.pathname;
  const cleanPath = path.replace(/\/+$/, '');

  if (isRedirectSubscriptionsEnabled) {
    if (path === '/' || path === '' || path === '/index') {
      console.log('[DeSocial] Redirecting from Home to Subscriptions');
      window.location.replace('/feed/subscriptions');
      return;
    }
  }

  if (isRedirectChannelVideosEnabled) {
    // Matches @handle, /channel/ID, /c/name, /user/name with optional /featured
    const channelMatch = cleanPath.match(/^(\/@[^\/]+|\/channel\/[^\/]+|\/c\/[^\/]+|\/user\/[^\/]+)(?:\/featured)?$/i);
    if (channelMatch && channelMatch[1]) {
      const baseChannel = channelMatch[1];
      const targetUrl = `${baseChannel}/videos`;
      if (cleanPath !== targetUrl && !cleanPath.endsWith('/videos')) {
        console.log(`[DeSocial] Redirecting channel home to videos: ${targetUrl}`);
        window.location.replace(targetUrl);
      }
    }
  }
}

function needsUrlWatcher() {
  return isRedirectSubscriptionsEnabled || isRedirectChannelVideosEnabled || isCleanThumbnailEnabled;
}

function startUrlWatcher() {
  if (watcherInterval || document.hidden || !needsUrlWatcher()) return;
  watcherInterval = setInterval(() => {
    if (document.hidden || !needsUrlWatcher()) {
      stopUrlWatcher();
      return;
    }
    if (window.location.href !== lastObservedUrl) {
      lastObservedUrl = window.location.href;
      checkRedirects();
      if (isCleanThumbnailEnabled) {
        processCleanThumbnails();
      }
    }
  }, 200);
}

function stopUrlWatcher() {
  if (watcherInterval) {
    clearInterval(watcherInterval);
    watcherInterval = null;
  }
}

function syncUrlWatcher() {
  if (needsUrlWatcher() && !document.hidden) {
    startUrlWatcher();
  } else {
    stopUrlWatcher();
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopUrlWatcher();
  } else {
    lastObservedUrl = window.location.href;
    checkRedirects();
    syncUrlWatcher();
    if (isContentBlockerMasterEnabled) {
      processContentBlocker();
    }
  }
});

// Rewrite channel/home links on click so redirects happen before SPA navigation starts
document.addEventListener('click', (e) => {
  if (!isRedirectSubscriptionsEnabled && !isRedirectChannelVideosEnabled) return;

  const anchor = e.target.closest('a');
  if (anchor) {
    const href = anchor.getAttribute('href');
    if (href) {
      if (isRedirectSubscriptionsEnabled && (href === '/' || href === 'https://www.youtube.com/' || href === 'https://m.youtube.com/')) {
        anchor.setAttribute('href', '/feed/subscriptions');
      } else if (isRedirectChannelVideosEnabled) {
        const cleanHref = href.split('?')[0].split('#')[0].replace(/\/+$/, '');
        const match = cleanHref.match(/^(\/@[^\/]+|\/channel\/[^\/]+|\/c\/[^\/]+|\/user\/[^\/]+)(?:\/featured)?$/i);
        if (match && match[1]) {
          anchor.setAttribute('href', `${match[1]}/videos`);
        }
      }
    }
  }

  checkRedirects();
  setTimeout(checkRedirects, 50);
  setTimeout(checkRedirects, 200);
}, true);

const CUSTOM_FEATURE_KEYS = [
  'distractions_auto_play',
  'distractions_redirect_subscriptions',
  'distractions_redirect_channel_videos',
  'clean_video_thumbnails',
  'content_blocker_enabled',
  'content_blocker_channel_enabled',
  'content_blocker_video_enabled',
  'blocked_channels',
  'blocked_videos',
  'blocked_titles'
];

// Content Blocker (Channels, Videos & Titles)
let isContentBlockerMasterEnabled = true;
let isChannelBlockerEnabled = true;
let isVideoBlockerEnabled = true;
let blockedChannelsList = [];
let blockedVideosList = [];
let blockedTitlesList = [];
const videoChannelCache = new Map();
let contentBlockerObserver = null;
let contentBlockerThrottle = null;

const CONTENT_CARD_SELECTORS = [
  // Desktop
  'ytd-rich-item-renderer',
  'ytd-video-renderer',
  'ytd-compact-video-renderer',
  'ytd-grid-video-renderer',
  'ytd-reel-item-renderer',
  'ytd-channel-renderer',
  'ytd-playlist-renderer',
  'ytd-compact-playlist-renderer',
  'ytd-playlist-video-renderer',
  'ytd-playlist-panel-video-renderer',
  'ytd-radio-renderer',
  'ytd-compact-radio-renderer',
  'ytd-movie-renderer',
  'ytd-compact-movie-renderer',
  'yt-lockup-view-model',
  'channel-renderer-view-model',
  'yt-channel-renderer-view-model',
  'a.ytp-suggestion-set',
  'a.ytp-videowall-still',
  // Mobile (m.youtube.com) & Shorts
  'ytm-rich-item-renderer',
  'ytm-compact-channel-renderer',
  'ytm-channel-renderer',
  'ytm-media-item',
  'ytm-compact-video-renderer',
  'ytm-video-with-context-renderer',
  'ytm-reel-item-renderer',
  'ytm-shorts-lockup-view-model',
  'ytm-shorts-lockup-view-model-v2',
  'ytm-playlist-renderer',
  'ytm-compact-playlist-renderer',
  'ytm-radio-renderer',
  'ytm-lockup-view-model',
  'lockup-view-model',
  '.ytm-lockup-view-model'
].join(', ');

function isCurrentChannelPageOf(entry) {
  if (!entry) return false;
  const p = (window.location.pathname || '').toLowerCase();
  const cid = (entry.channelId || '').toLowerCase();
  const handle = (entry.handle || '').toLowerCase();
  const val = (entry.value || entry.id || '').toLowerCase();
  if (handle && p.startsWith('/' + (handle.startsWith('@') ? handle : '@' + handle))) return true;
  if (cid && p.startsWith('/channel/' + cid)) return true;
  if (val.startsWith('@') && p.startsWith('/' + val)) return true;
  if (val.startsWith('uc') && p.startsWith('/channel/' + val)) return true;
  if (entry.type === 'custom' && val) {
    return p.startsWith('/c/' + val) || p.startsWith('/user/' + val);
  }
  return false;
}

function ensureBlockerStyles() {
  const styleId = 'desocial-content-blocker-style';
  if (document.getElementById(styleId)) return;

  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = `
    .desocial-content-blocked,
    ytm-video-with-context-renderer:has(.desocial-content-blocked),
    ytm-compact-video-renderer:has(.desocial-content-blocked),
    ytm-rich-item-renderer:has(.desocial-content-blocked),
    ytd-rich-item-renderer:has(.desocial-content-blocked),
    ytd-video-renderer:has(.desocial-content-blocked),
    ytd-compact-video-renderer:has(.desocial-content-blocked),
    yt-lockup-view-model:has(.desocial-content-blocked),
    ytd-compact-video-renderer.desocial-content-blocked,
    yt-lockup-view-model.desocial-content-blocked,
    ytm-item-section-renderer:has(> lazy-list > ytm-video-with-context-renderer.desocial-content-blocked:only-child),
    ytm-item-section-renderer:has(> ytm-video-with-context-renderer.desocial-content-blocked:only-child),
    ytm-item-section-renderer:has(> lazy-list > .desocial-content-blocked:only-child),
    ytm-item-section-renderer:has(> .desocial-content-blocked:only-child) {
      display: none !important;
    }
    html[data-desocial-blocker-enabled="false"] [data-desocial-action],
    html[data-desocial-blocker-enabled="false"] .desocial-block-btn,
    html[data-desocial-blocker-enabled="false"] ytd-menu-service-item-renderer[data-desocial-action],
    html[data-desocial-blocker-enabled="false"] yt-list-item-view-model[data-desocial-action],
    html[data-desocial-blocker-enabled="false"] ytm-menu-service-item-renderer[data-desocial-action],
    html[data-desocial-blocker-enabled="false"] ytm-menu-navigation-item-renderer[data-desocial-action],
    html[data-desocial-blocker-enabled="false"] ytm-menu-item[data-desocial-action],
    html[data-desocial-blocker-enabled="false"] tp-yt-paper-item:has(.desocial-block-btn),
    html[data-desocial-blocker-enabled="false"] yt-list-item-view-model:has(.desocial-block-btn) {
      display: none !important;
    }
  `;
  const target = document.head || document.documentElement;
  if (target) target.appendChild(style);
}

function updateBlockerState(enabled) {
  isContentBlockerMasterEnabled = enabled;
  if (document.documentElement) {
    document.documentElement.setAttribute('data-desocial-blocker-enabled', enabled ? 'true' : 'false');
  }
  window.postMessage({ from: 'DESOCIAL_CONTENT', type: 'setBlockerState', enabled: enabled }, '*');
}

// Extract channel info from a card (Desktop & Mobile, including Collabs and Search Results)
function extractCardChannelData(card) {
  const handles = new Set();
  const channelIds = new Set();
  const customUrls = new Set();
  const names = new Set();

  if (!card) return { handles, channelIds, customUrls, names };

  const vId = extractCardVideoId(card);
  if (vId && videoChannelCache.has(vId)) {
    const cached = videoChannelCache.get(vId);
    if (cached.channelId && cached.channelId.startsWith('UC')) {
      channelIds.add(cached.channelId);
    }
    if (cached.channelHandle) {
      const h = cached.channelHandle.startsWith('@') ? cached.channelHandle.toLowerCase() : '@' + cached.channelHandle.toLowerCase();
      handles.add(h);
    }
    if (cached.channelName && cached.channelName.trim()) {
      names.add(cached.channelName.trim().toLowerCase());
    }
  }

  // Validate stamped dataset attributes against vId when present to avoid stale recycled cards
  const stampedVid = card.getAttribute('data-desocial-video-id') || card.dataset?.desocialVideoId;
  const isVideoMatch = !stampedVid || !vId || stampedVid === vId;
  if (isVideoMatch) {
    const dtCid = card.getAttribute('data-desocial-channel-id') || card.dataset.desocialChannelId || card.getAttribute('channel-id') || card.getAttribute('data-channel-id') || card.getAttribute('browse-id') || card.getAttribute('data-browse-id');
    if (dtCid && dtCid.startsWith('UC')) {
      channelIds.add(dtCid);
    } else if (dtCid && dtCid.startsWith('@')) {
      handles.add(dtCid.toLowerCase());
    }

    const dtHandle = card.getAttribute('data-desocial-channel-handle') || card.dataset.desocialChannelHandle;
    if (dtHandle) {
      const cleanH = dtHandle.startsWith('@') ? dtHandle.toLowerCase() : '@' + dtHandle.toLowerCase();
      handles.add(cleanH);
    }

    const dtName = card.getAttribute('data-desocial-channel-name') || card.dataset.desocialChannelName;
    if (dtName) {
      const cleanN = dtName.trim().toLowerCase();
      if (cleanN) names.add(cleanN);
    }

    // Check child elements for data attributes (scoped strictly to current card)
    const elementsWithAttr = card.querySelectorAll('[data-desocial-channel-id], [data-desocial-channel-handle], [data-desocial-channel-name], [channel-id], [data-channel-id], [browse-id], [data-browse-id]');
    elementsWithAttr.forEach((el) => {
      if (el !== card && el.closest(CONTENT_CARD_SELECTORS) !== card) return;
      const cid = el.getAttribute('data-desocial-channel-id') || el.getAttribute('channel-id') || el.getAttribute('data-channel-id') || el.getAttribute('browse-id') || el.getAttribute('data-browse-id');
      if (cid && cid.startsWith('UC')) channelIds.add(cid);
      else if (cid && cid.startsWith('@')) handles.add(cid.toLowerCase());

      const h = el.getAttribute('data-desocial-channel-handle');
      if (h) handles.add(h.startsWith('@') ? h.toLowerCase() : '@' + h.toLowerCase());

      const n = el.getAttribute('data-desocial-channel-name');
      if (n && n.trim()) names.add(n.trim().toLowerCase());
    });
  }

  // Scoped to the current card so nested or sibling cards aren't mixed in
  const linksToCheck = card.matches('a[href]') ? [card, ...card.querySelectorAll('a[href]')] : Array.from(card.querySelectorAll('a[href]'));

  linksToCheck.forEach((a) => {
    if (a !== card && a.closest(CONTENT_CARD_SELECTORS) !== card) return;
    const href = a.getAttribute('href') || '';

    // Handle /@handle (strictly matches whole handle segment, e.g. /@mrbeast, NOT /@mrbeast2)
    const hMatch = href.match(/\/@([a-zA-Z0-9_.-]+)(?:[/?#]|$)/i);
    if (hMatch) {
      handles.add('@' + hMatch[1].toLowerCase());
    }

    // Channel ID /channel/UC...
    const cMatch = href.match(/\/channel\/([a-zA-Z0-9_-]+)(?:[/?#]|$)/i);
    if (cMatch) {
      channelIds.add(cMatch[1]);
    }

    // Custom URL /c/... or /user/...
    const uMatch = href.match(/\/(?:c|user)\/([a-zA-Z0-9_.-]+)(?:[/?#]|$)/i);
    if (uMatch) {
      customUrls.add(uMatch[1].toLowerCase());
    }
  });

  const bylineContainers = card.querySelectorAll(
    'ytd-channel-name, #channel-name, .ytm-badge-and-byline-renderer, ytm-badge-and-byline-renderer, ' +
    '#byline-container, #byline, .media-channel, .compact-media-item-byline, .media-item-byline, ' +
    'ytm-video-with-context-renderer .subhead, ytm-channel-name, ' +
    '.slim-owner-icon-and-title, yt-lockup-byline-view-model, yt-content-metadata-view-model, ' +
    '.yt-lockup-metadata-view-model, .yt-content-metadata-view-model__metadata-row, .yt-lockup-metadata-view-model__metadata, .yt-core-attributed-string'
  );
  bylineContainers.forEach((el) => {
    if (el !== card && el.closest(CONTENT_CARD_SELECTORS) !== card) return;
    const a = el.querySelector('a');
    let rawTxt = '';
    if (a) {
      rawTxt = a.textContent || '';
    } else {
      const firstSpan = el.querySelector('span, .ytm-badge-and-byline-item-byline');
      if (firstSpan && firstSpan.textContent) {
        rawTxt = firstSpan.textContent;
      } else {
        rawTxt = el.textContent || '';
      }
    }

    // Extract channel name before separators like •, ·, |, \n
    let cleanTxt = rawTxt.split(/[•·|\n]/)[0].trim().toLowerCase();
    cleanTxt = cleanTxt.replace(/[✔✓]/g, '').trim();

    if (cleanTxt && cleanTxt.length > 1 && !/^\d+(\.\d+)?[kmb]?\s+views$/i.test(cleanTxt) && !/^\d+\s+(sec|min|hour|day|week|month|year)s?\s+ago$/i.test(cleanTxt)) {
      names.add(cleanTxt);
      const noSpace = cleanTxt.replace(/\s+/g, '');
      if (noSpace.length > 1) {
        handles.add('@' + noSpace);
      }
    }
  });

  return { handles, channelIds, customUrls, names };
}

// Extract Video ID from card (scoped strictly to current card)
function extractCardVideoId(card) {
  if (!card) return null;
  if (card.matches && card.matches('a[href*="watch"], a[href*="/shorts/"], a[href*="youtu.be/"]')) {
    const href = card.getAttribute('href') || '';
    const vid = extractVideoId(href);
    if (vid) return vid;
  }
  const dVid = card.getAttribute('data-video-id') || card.dataset?.videoId;
  if (dVid) return dVid;

  const videoLinks = card.querySelectorAll('a[href*="watch"], a[href*="/shorts/"], a[href*="youtu.be/"]');
  for (const a of videoLinks) {
    if (a !== card && a.closest(CONTENT_CARD_SELECTORS) !== card) continue;
    const href = a.getAttribute('href') || '';
    const vid = extractVideoId(href);
    if (vid) return vid;
  }

  // Check card thumbnail
  const imgs = card.querySelectorAll('img');
  for (const img of imgs) {
    if (img !== card && img.closest(CONTENT_CARD_SELECTORS) !== card) continue;
    const src = img.currentSrc || img.src || img.getAttribute('data-src') || '';
    const vid = extractVideoId(src);
    if (vid) return vid;
  }

  return null;
}

// Check if card matches any blocked channel (EXACT MATCH ONLY - handles Channel ID, Handle, Custom URL, and Name)
function isChannelMatch(channelData, blockedList) {
  if (!channelData || !blockedList || blockedList.length === 0) return null;

  for (const item of blockedList) {
    const val = (item.value || item.id || '').toLowerCase();
    const cid = (item.channelId || (val.startsWith('uc') ? val : '')).toLowerCase();
    const handle = (item.handle || (val.startsWith('@') ? val : (item.display && item.display.startsWith('@') ? item.display : ''))).toLowerCase();
    const name = (item.name || (item.type === 'custom' ? val : '') || (item.display && !item.display.startsWith('@') && !item.display.startsWith('UC') ? item.display : '')).toLowerCase();

    if (cid && cid.startsWith('uc')) {
      for (const cardCid of channelData.channelIds) {
        if (cardCid.toLowerCase() === cid) return item;
      }
    }

    if (handle) {
      const cleanH = handle.startsWith('@') ? handle : '@' + handle;
      if (channelData.handles.has(cleanH)) return item;
      const noAt = cleanH.replace(/^@/, '');
      if (channelData.customUrls.has(noAt)) return item;
      for (const cardName of channelData.names) {
        const cleanCardName = cardName.replace(/\s+/g, '');
        if (cardName === noAt || cardName === cleanH || cleanCardName === noAt) return item;
      }
    }

    if (name && name.length > 1) {
      if (channelData.customUrls.has(name)) return item;
      for (const cardName of channelData.names) {
        if (cardName === name) return item;
      }
      const noSpace = name.replace(/\s+/g, '');
      if (channelData.handles.has('@' + noSpace)) return item;
      if (channelData.customUrls.has(noSpace)) return item;
      for (const cardName of channelData.names) {
        if (cardName.replace(/\s+/g, '') === noSpace) return item;
      }
    }

    // Fallback: match by item.value directly
    if (val.startsWith('uc')) {
      for (const cardCid of channelData.channelIds) {
        if (cardCid.toLowerCase() === val) return item;
      }
    } else if (val.startsWith('@')) {
      if (channelData.handles.has(val)) return item;
      const noAtVal = val.replace(/^@/, '');
      for (const cardName of channelData.names) {
        if (cardName.replace(/\s+/g, '') === noAtVal) return item;
      }
    } else if (val && val.length > 1) {
      if (channelData.customUrls.has(val)) return item;
      for (const cardName of channelData.names) {
        if (cardName === val || cardName.replace(/\s+/g, '') === val.replace(/\s+/g, '')) return item;
      }
    }
  }
  return null;
}

function isVideoMatch(videoId, blockedList) {
  if (!videoId) return null;
  for (const item of blockedList) {
    if (item.videoId === videoId) return item;
  }
  return null;
}

function normalizeText(str) {
  return String(str || '')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function extractCardTitle(card) {
  if (!card) return '';

  const stampedTitle = card.getAttribute('data-desocial-video-title');
  if (stampedTitle && stampedTitle.trim()) return stampedTitle.trim();

  const vId = extractCardVideoId(card);
  if (vId && videoChannelCache.has(vId)) {
    const cachedTitle = videoChannelCache.get(vId)?.videoTitle;
    if (cachedTitle && cachedTitle.trim()) return cachedTitle.trim();
  }

  // Check specific video-title selectors in priority order before generic h3/h4
  const selectorGroups = [
    '#video-title, a#video-title-link, yt-formatted-string#video-title',
    '.yt-lockup-metadata-view-model-wiz__title, .yt-lockup-metadata-view-model__title, .yt-lockup-metadata-view-model-wiz__heading-reset',
    '.media-item-headline, .compact-media-item-headline',
    '.shortsLockupViewModelHostMetadataTitle, .shortsLockupViewModelHostOutsideMetadataTitle, .reel-item-endpoint',
    '.ytp-videowall-still-info-title',
    'h3, h4'
  ];

  for (let g = 0; g < selectorGroups.length; g++) {
    const candidates = card.querySelectorAll(selectorGroups[g]);
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      const t = (el.getAttribute('title') || el.textContent || el.getAttribute('aria-label') || '').trim();
      if (t) return t;
    }
  }

  const link = card.querySelector('a[href*="watch"][title], a[href*="/shorts/"][title], a[href*="watch"][aria-label], a[href*="/shorts/"][aria-label]');
  if (link) {
    const lt = (link.getAttribute('title') || link.getAttribute('aria-label') || '').trim();
    if (lt) return lt;
  }

  return (card.getAttribute('title') || card.getAttribute('aria-label') || '').trim();
}

let normalizedBlockedTitles = [];

function rebuildNormalizedTitles() {
  normalizedBlockedTitles = blockedTitlesList
    .map((entry) => {
      const raw = typeof entry === 'string' ? entry : (entry && (entry.keyword || entry.text || entry.display));
      const norm = normalizeText(raw);
      return norm ? { raw, norm } : null;
    })
    .filter(Boolean);
}

function isTitleMatch(title) {
  if (!title || !normalizedBlockedTitles.length) return null;
  const normalizedTitle = normalizeText(title);
  if (!normalizedTitle) return null;

  for (let i = 0; i < normalizedBlockedTitles.length; i++) {
    if (normalizedTitle.includes(normalizedBlockedTitles[i].norm)) {
      return normalizedBlockedTitles[i].raw;
    }
  }
  return null;
}

function clearBlockedElement(el) {
  el.classList.remove('desocial-content-blocked');
  delete el.dataset.desocialBlockedReason;
  delete el.dataset.desocialBlockedShelf;
  if (el.style.display === 'none') el.style.removeProperty('display');
  el.removeAttribute('is-dismissed');
}

const OUTER_CARD_SELECTORS = 'ytm-video-with-context-renderer, ytm-compact-video-renderer, ytm-rich-item-renderer, ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, yt-lockup-view-model';

function processContentBlocker() {
  ensureBlockerStyles();

  const hasBlockedChannels = isChannelBlockerEnabled && blockedChannelsList.length > 0;
  const hasBlockedVideos = isVideoBlockerEnabled && blockedVideosList.length > 0;
  const hasBlockedTitles = normalizedBlockedTitles.length > 0;

  if (!isContentBlockerMasterEnabled || (!hasBlockedChannels && !hasBlockedVideos && !hasBlockedTitles)) {
    const allBlocked = document.querySelectorAll('.desocial-content-blocked, [data-desocial-blocked-reason], [data-desocial-blocked-shelf]');
    allBlocked.forEach(clearBlockedElement);
    return;
  }

  const cards = document.querySelectorAll(CONTENT_CARD_SELECTORS);
  cards.forEach((card) => {
    let blockReason = null;

    // Only exempt cards actually inside the channel's own page, not stale Search/Home/Watch cards during SPA navigation
    if (hasBlockedChannels) {
      const channelData = extractCardChannelData(card);
      const matchedChannel = isChannelMatch(channelData, blockedChannelsList);
      const onOwnChannelCard = isCurrentChannelPageOf(matchedChannel) && !card.closest('ytd-search, ytd-watch-flexy, ytd-browse[page-subtype="home"]');
      if (matchedChannel && !onOwnChannelCard) {
        blockReason = 'channel:' + (matchedChannel.value || matchedChannel.display);
      }
    }

    if (!blockReason && hasBlockedVideos) {
      const videoId = extractCardVideoId(card);
      if (videoId && isVideoMatch(videoId, blockedVideosList)) {
        blockReason = 'video:' + videoId;
      }
    }

    if (!blockReason && hasBlockedTitles) {
      const title = extractCardTitle(card);
      const matchedKw = isTitleMatch(title);
      if (matchedKw) {
        blockReason = 'title:' + matchedKw;
      }
    }

    const outer = card.closest(OUTER_CARD_SELECTORS);
    if (blockReason) {
      if (!card.classList.contains('desocial-content-blocked')) {
        card.classList.add('desocial-content-blocked');
        card.dataset.desocialBlockedReason = blockReason;
        card.style.setProperty('display', 'none', 'important');
      }
      if (outer && outer !== card && !outer.classList.contains('desocial-content-blocked')) {
        outer.classList.add('desocial-content-blocked');
        outer.dataset.desocialBlockedReason = blockReason;
        outer.style.setProperty('display', 'none', 'important');
      }
    } else if (card.classList.contains('desocial-content-blocked') || card.dataset.desocialBlockedReason) {
      if (!card.querySelector('.desocial-content-blocked')) {
        clearBlockedElement(card);
      }
      if (outer && outer !== card && !outer.querySelector('.desocial-content-blocked')) {
        clearBlockedElement(outer);
      }
    }
  });

  // Hide shelves whose video items are all blocked so no empty gaps remain
  const shelves = document.querySelectorAll('ytd-shelf-renderer, ytm-shelf-renderer, ytd-reel-shelf-renderer, grid-shelf-view-model, ytm-item-section-renderer');
  shelves.forEach((shelf) => {
    const items = shelf.querySelectorAll('ytm-video-with-context-renderer, ytm-compact-video-renderer, ytm-media-item, ytm-rich-item-renderer, ytd-rich-item-renderer, ytd-video-renderer, ytd-grid-video-renderer, ytd-reel-item-renderer');
    if (items.length === 0) return;

    let allBlocked = true;
    for (let i = 0; i < items.length; i++) {
      if (!items[i].classList.contains('desocial-content-blocked') && !items[i].closest('.desocial-content-blocked')) {
        allBlocked = false;
        break;
      }
    }
    if (allBlocked) {
      shelf.classList.add('desocial-content-blocked');
      shelf.dataset.desocialBlockedShelf = 'true';
      shelf.style.setProperty('display', 'none', 'important');
    } else if (shelf.dataset.desocialBlockedShelf) {
      clearBlockedElement(shelf);
    }
  });
}

function throttledContentBlocker() {
  if (!isContentBlockerMasterEnabled || contentBlockerThrottle || document.hidden) return;
  contentBlockerThrottle = setTimeout(() => {
    contentBlockerThrottle = null;
    processContentBlocker();
  }, 100);
}

function startContentBlockerObserver() {
  if (contentBlockerObserver || !isContentBlockerMasterEnabled) return;
  const target = document.body || document.documentElement;
  if (!target) return;

  contentBlockerObserver = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'childList' && m.addedNodes.length > 0) {
        throttledContentBlocker();
        break;
      }
      if (m.type === 'attributes') {
        throttledContentBlocker();
        break;
      }
      if (m.type === 'characterData') {
        // Ignore player clock ticks (0:01 -> 0:02) so watching a video stays idle
        const parent = m.target.parentElement;
        if (parent && parent.closest('.html5-video-player, ytd-live-chat-frame')) continue;
        throttledContentBlocker();
        break;
      }
    }
  });
  contentBlockerObserver.observe(target, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['title', 'aria-label', 'data-desocial-video-id', 'data-desocial-video-title']
  });
}

function stopContentBlockerObserver() {
  if (contentBlockerObserver) {
    contentBlockerObserver.disconnect();
    contentBlockerObserver = null;
  }
  if (contentBlockerThrottle) {
    clearTimeout(contentBlockerThrottle);
    contentBlockerThrottle = null;
  }
}

function safeStorageSet(data) {
  if (!api?.runtime?.id) return;
  try {
    api.storage.local.set(data);
  } catch (_) {}
}

function showDeSocialToast(message) {
  let toast = document.getElementById('desocial-toast-container');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'desocial-toast-container';
    toast.style.cssText =
      'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);' +
      'background:rgba(20,20,24,0.92);color:#FAFAFA;font-family:sans-serif;' +
      'font-size:13px;font-weight:600;padding:8px 16px;border-radius:999px;' +
      'pointer-events:none;z-index:2147483647;opacity:0;transition:opacity 0.18s ease;';
    const target = document.body || document.documentElement;
    if (target) target.appendChild(toast);
  }

  toast.textContent = message;
  toast.style.opacity = '1';

  clearTimeout(toast.__hideTimer);
  toast.__hideTimer = setTimeout(() => {
    toast.style.opacity = '0';
  }, 2000);
}

function handleContextBlock(blockData) {
  if (!blockData) return;
  const { type, info } = blockData;

  if (type === 'channel') {
    let channelId = (info?.id || '').trim();
    let channelHandle = (info?.handle || '').trim();
    let channelName = (info?.name || '').trim();

    if (!channelId && !channelHandle && !channelName) {
      showDeSocialToast('Could not resolve channel');
      return;
    }

    // If ID was passed as handle or URL
    if (channelId.startsWith('http://') || channelId.startsWith('https://')) {
      const hMatch = channelId.match(/\/@([a-zA-Z0-9_.-]+)/i);
      const cMatch = channelId.match(/\/channel\/(UC[a-zA-Z0-9_-]{22})/i);
      if (cMatch) channelId = cMatch[1];
      else if (hMatch && !channelHandle) channelHandle = '@' + hMatch[1];
    }

    if (channelId.startsWith('@') && !channelHandle) {
      channelHandle = channelId;
    }

    // Determine clean @handle display for extension UI (e.g. @mrbeast)
    let displayHandle = '';
    if (channelHandle) {
      displayHandle = channelHandle.startsWith('@') ? channelHandle : '@' + channelHandle;
    } else if (channelId && channelId.startsWith('@')) {
      displayHandle = channelId;
    } else if (channelName) {
      displayHandle = '@' + channelName.toLowerCase().replace(/\s+/g, '');
    } else if (channelId && channelId.startsWith('UC')) {
      displayHandle = channelId;
    } else if (channelId) {
      displayHandle = channelId;
    }

    if (!displayHandle || displayHandle === '@unknown') {
      showDeSocialToast('Could not resolve channel');
      return;
    }

    // Clean display title formatted with @handle (e.g. @mrbeast)
    const displayTitle = displayHandle.startsWith('@')
      ? displayHandle
      : (channelHandle ? (channelHandle.startsWith('@') ? channelHandle : '@' + channelHandle) : (channelName ? '@' + channelName.toLowerCase().replace(/\s+/g, '') : displayHandle));

    // Prefer 24-char UC channel ID as primary key when available
    const isUCID = channelId.startsWith('UC') && channelId.length === 24;
    const primaryVal = isUCID ? channelId : displayTitle.toLowerCase();
    const channelType = isUCID ? 'channelId' : 'handle';

    const exists = blockedChannelsList.some(it => {
      const v = (it.value || it.id || '').toLowerCase();
      const d = (it.display || '').toLowerCase();
      const h = (it.handle || '').toLowerCase();
      const n = (it.name || '').toLowerCase();
      return (primaryVal && v === primaryVal.toLowerCase()) ||
             (channelId && v === channelId.toLowerCase()) ||
             (displayTitle && (d === displayTitle.toLowerCase() || h === displayTitle.toLowerCase())) ||
             (channelHandle && (h === channelHandle.toLowerCase() || v === channelHandle.toLowerCase())) ||
             (channelName && n === channelName.toLowerCase());
    });

    if (exists) {
      showDeSocialToast('Already blocked');
    } else {
      const newEntry = {
        id: primaryVal,
        type: channelType,
        value: primaryVal,
        display: displayTitle,
        channelId: isUCID ? channelId : (channelId.startsWith('UC') ? channelId : ''),
        handle: displayTitle.startsWith('@') ? displayTitle : (channelHandle ? (channelHandle.startsWith('@') ? channelHandle : '@' + channelHandle) : ''),
        name: channelName || '',
        addedAt: Date.now()
      };
      blockedChannelsList.unshift(newEntry);
      processContentBlocker();
      showDeSocialToast('Blocked ' + displayTitle);
      safeStorageSet({ blocked_channels: blockedChannelsList });
    }
  } else if (type === 'video') {
    let vid = (info?.id || info?.videoId || '').trim();
    if (!vid) return;

    const match = vid.match(/(?:[?&]v=|\/watch\?v=|\/shorts\/|\/embed\/|youtu\.be\/|^)([a-zA-Z0-9_-]{11})/);
    if (match && match[1]) {
      vid = match[1];
    }
    if (vid.length !== 11) return;

    const exists = blockedVideosList.some(it => it.videoId === vid);

    if (exists) {
      showDeSocialToast('Already blocked');
    } else {
      const title = (info?.title || info?.name || '').trim();
      const newEntry = {
        id: vid,
        videoId: vid,
        title,
        display: title || vid,
        addedAt: Date.now()
      };
      blockedVideosList.unshift(newEntry);
      processContentBlocker();
      showDeSocialToast('Video blocked');
      safeStorageSet({ blocked_videos: blockedVideosList });
    }
  }
}

window.addEventListener('message', (event) => {
  if (event.source !== window || !event.data || event.data.from !== 'DESOCIAL_PAGE') return;
  if (event.data.type === 'contextBlockData') {
    handleContextBlock(event.data.data);
  } else if (event.data.type === 'videoChannelMapUpdate' && Array.isArray(event.data.data)) {
    event.data.data.forEach(([vId, cData]) => {
      if (vId && cData) {
        videoChannelCache.set(vId, cData);
      }
    });
    if (videoChannelCache.size > 1000) {
      const excess = videoChannelCache.size - 1000;
      const keys = videoChannelCache.keys();
      for (let i = 0; i < excess; i++) {
        videoChannelCache.delete(keys.next().value);
      }
    }
    if (isContentBlockerMasterEnabled) processContentBlocker();
  }
});

const BUNDLED_FILTERS = {
  distractions_recommendation_basic: ['distractions_posts', 'distractions_search_annoyances']
};

function syncFilterWithBundles(key, enabled) {
  if (enabled) applyFilter(key);
  else removeFilter(key);

  const bundled = BUNDLED_FILTERS[key];
  if (bundled) {
    bundled.forEach((subKey) => {
      if (enabled) applyFilter(subKey);
      else removeFilter(subKey);
    });
  }
}

function init() {
  const allKeys = Object.keys(FILTER_PATH_MAP).concat(CUSTOM_FEATURE_KEYS);
  api.storage.local.get(allKeys, (result) => {
    const bundledKeys = new Set(Object.values(BUNDLED_FILTERS).flat());
    Object.keys(FILTER_PATH_MAP).forEach((key) => {
      if (bundledKeys.has(key)) return;
      syncFilterWithBundles(key, result[key] === true);
    });
    isShortsDisabled = result['distractions_shorts'] === true;
    isRecommendationBasicDisabled = result['distractions_recommendation_basic'] === true;
    updateExploreSectionState();
    isSearchRowEnabled = result['advance_search_row'] === true;
    cleanSearchGridGaps();
    updateAutoPlayState(result['distractions_auto_play'] === true);
    isRedirectSubscriptionsEnabled = result['distractions_redirect_subscriptions'] === true;
    isRedirectChannelVideosEnabled = result['distractions_redirect_channel_videos'] === true;
    checkRedirects();
    const thumbEnabled = result['clean_video_thumbnails'] !== undefined ? result['clean_video_thumbnails'] === true : result['advance_clean_thumbnail'] === true;
    updateCleanThumbnailState(thumbEnabled);
    syncUrlWatcher();

    isContentBlockerMasterEnabled = result['content_blocker_enabled'] !== false;
    updateBlockerState(isContentBlockerMasterEnabled);
    isChannelBlockerEnabled = result['content_blocker_channel_enabled'] !== false;
    isVideoBlockerEnabled = result['content_blocker_video_enabled'] !== false;
    if (Array.isArray(result['blocked_channels'])) {
      blockedChannelsList = result['blocked_channels'].filter(it => {
        const d = (it.display || it.value || it.id || '').toLowerCase();
        return d !== '@unknown' && d !== 'unknown' && d !== '';
      });
      if (blockedChannelsList.length !== result['blocked_channels'].length) {
        safeStorageSet({ blocked_channels: blockedChannelsList });
      }
    }
    if (Array.isArray(result['blocked_videos'])) {
      blockedVideosList = result['blocked_videos'];
    }
    if (Array.isArray(result['blocked_titles'])) {
      blockedTitlesList = result['blocked_titles'];
      rebuildNormalizedTitles();
    }
    ensureBlockerStyles();
    processContentBlocker();
    if (isContentBlockerMasterEnabled) {
      startContentBlockerObserver();
    }
  });
}

api.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;

  Object.keys(changes).forEach((key) => {
    if (FILTER_PATH_MAP[key]) {
      syncFilterWithBundles(key, changes[key].newValue === true);
    }
    if (key === 'distractions_shorts') {
      isShortsDisabled = changes[key].newValue === true;
      updateShortsChipsState();
    }
    if (key === 'distractions_recommendation_basic') {
      isRecommendationBasicDisabled = changes[key].newValue === true;
      updateExploreSectionState();
    }
    if (key === 'advance_search_row') {
      isSearchRowEnabled = changes[key].newValue === true;
      cleanSearchGridGaps();
    }
    if (key === 'distractions_auto_play') {
      updateAutoPlayState(changes[key].newValue === true);
    }
    if (key === 'distractions_redirect_subscriptions') {
      isRedirectSubscriptionsEnabled = changes[key].newValue === true;
      checkRedirects();
      syncUrlWatcher();
    }
    if (key === 'distractions_redirect_channel_videos') {
      isRedirectChannelVideosEnabled = changes[key].newValue === true;
      checkRedirects();
      syncUrlWatcher();
    }
    if (key === 'clean_video_thumbnails' || key === 'advance_clean_thumbnail') {
      updateCleanThumbnailState(changes[key].newValue === true);
      syncUrlWatcher();
    }
    if (key === 'content_blocker_enabled') {
      const enabled = changes[key].newValue !== false;
      updateBlockerState(enabled);
      if (enabled) startContentBlockerObserver();
      else stopContentBlockerObserver();
      processContentBlocker();
    }
    if (key === 'content_blocker_channel_enabled') {
      isChannelBlockerEnabled = changes[key].newValue !== false;
      processContentBlocker();
    }
    if (key === 'content_blocker_video_enabled') {
      isVideoBlockerEnabled = changes[key].newValue !== false;
      processContentBlocker();
    }
    if (key === 'blocked_channels') {
      blockedChannelsList = (Array.isArray(changes[key].newValue) ? changes[key].newValue : []).filter(it => {
        const d = (it.display || it.value || it.id || '').toLowerCase();
        return d !== '@unknown' && d !== 'unknown' && d !== '';
      });
      processContentBlocker();
    }
    if (key === 'blocked_videos') {
      blockedVideosList = Array.isArray(changes[key].newValue) ? changes[key].newValue : [];
      processContentBlocker();
    }
    if (key === 'blocked_titles') {
      blockedTitlesList = Array.isArray(changes[key].newValue) ? changes[key].newValue : [];
      rebuildNormalizedTitles();
      processContentBlocker();
    }
  });
});

// Run init early (at document_start)
init();

// Move early document_start style/link elements into <head> once it exists
document.addEventListener('DOMContentLoaded', () => {
  if (document.head) {
    appliedStyles.forEach((linkEl) => {
      if (linkEl && linkEl.parentElement === document.documentElement) {
        document.head.appendChild(linkEl);
      }
    });
    const blockerStyle = document.getElementById('desocial-content-blocker-style');
    if (blockerStyle && blockerStyle.parentElement === document.documentElement) {
      document.head.appendChild(blockerStyle);
    }
  }
  updateExploreSectionState();
  if (isSearchRowEnabled) {
    cleanSearchGridGaps();
  }
  processContentBlocker();
});

window.addEventListener('load', () => {
  if (!isContentBlockerMasterEnabled) return;
  processContentBlocker();
  setTimeout(processContentBlocker, 500);
  setTimeout(processContentBlocker, 1500);
});

// Re-check on all Desktop & Mobile YouTube SPA transitions
const YT_NAV_EVENTS = [
  'yt-navigate-start',
  'yt-navigate-finish',
  'ytm-navigate-start',
  'ytm-navigate-finish',
  'yt-page-data-updated',
  'popstate',
  'state-change'
];

YT_NAV_EVENTS.forEach((eventName) => {
  window.addEventListener(eventName, () => {
    checkRedirects();
    updateShortsChipsState();
    updateExploreSectionState();
    if (isSearchRowEnabled) {
      cleanSearchGridGaps();
    }
    if (isCleanThumbnailEnabled) {
      processCleanThumbnails();
    }
    processContentBlocker();

    // On full navigation finish, re-run deferred DOM processors for elements
    // that YouTube renders after the initial paint. Do NOT call init() here —
    // api.storage.onChanged already keeps all flags in sync in real-time.
    if (eventName === 'yt-navigate-finish' || eventName === 'ytm-navigate-finish') {
      updateShortsChipsState();
      setTimeout(updateShortsChipsState, 300);
      setTimeout(updateShortsChipsState, 1000);
      updateExploreSectionState();
      setTimeout(updateExploreSectionState, 300);
      setTimeout(updateExploreSectionState, 1000);
      if (isSearchRowEnabled) {
        cleanSearchGridGaps();
        setTimeout(cleanSearchGridGaps, 300);
        setTimeout(cleanSearchGridGaps, 1000);
      }
      if (isAutoPlayDisabled) {
        enforceDisableAutoPlay();
        setTimeout(enforceDisableAutoPlay, 500);
        setTimeout(enforceDisableAutoPlay, 1500);
      }
      if (isCleanThumbnailEnabled) {
        processCleanThumbnails();
        setTimeout(processCleanThumbnails, 300);
        setTimeout(processCleanThumbnails, 1000);
      }
      processContentBlocker();
      setTimeout(processContentBlocker, 300);
      setTimeout(processContentBlocker, 1000);
    }
  });
});

