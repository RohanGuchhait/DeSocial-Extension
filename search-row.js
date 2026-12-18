// DeSocial - Search Row & Grid Gap Cleanup Module
// Manages search multi-column grid layout, gap cleanup, and shorts chip filtering

let isSearchRowEnabled = false;
let isShortsDisabled = false;
let isRecommendationBasicDisabled = false;
let exploreObserver = null;
let exploreThrottle = null;

function updateExploreSectionState() {
  const sections = document.querySelectorAll('ytd-guide-section-renderer, ytm-guide-section-renderer');
  sections.forEach((section) => {
    const header = section.querySelector('#guide-section-title, h3, .guide-section-title, yt-formatted-string');
    const titleText = (header && header.textContent) ? header.textContent.trim().toLowerCase() : '';
    const isExplore = titleText === 'explore' ||
      Boolean(section.querySelector('a[href*="/feed/trending"], a[href*="/gaming"], a[href*="/feed/explore"], a[href*="/feed/courses_destination"], a[href*="/feed/podcasts"], a[href*="/channel/UC-9-kyTW8ZkZNDHQJ6FgpwQ"]'));

    if (isExplore) {
      if (isRecommendationBasicDisabled) {
        if (section.style.display !== 'none') {
          section.style.setProperty('display', 'none', 'important');
        }
      } else {
        section.style.removeProperty('display');
      }
    }
  });

  if (isRecommendationBasicDisabled) {
    if (!exploreObserver && (document.body || document.documentElement)) {
      exploreObserver = new MutationObserver(() => {
        if (!isRecommendationBasicDisabled || exploreThrottle || document.hidden) return;
        exploreThrottle = setTimeout(() => {
          exploreThrottle = null;
          if (isRecommendationBasicDisabled && !document.hidden) {
            updateExploreSectionState();
          }
        }, 200);
      });
      exploreObserver.observe(document.body || document.documentElement, {
        childList: true,
        subtree: true
      });
    }
  } else {
    if (exploreObserver) {
      exploreObserver.disconnect();
      exploreObserver = null;
    }
    if (exploreThrottle) {
      clearTimeout(exploreThrottle);
      exploreThrottle = null;
    }
  }
}

function updateShortsChipsState() {
  const chips = document.querySelectorAll('yt-chip-cloud-chip-renderer, ytm-chip-cloud-chip-renderer');
  chips.forEach((chip) => {
    if (chip.textContent.trim().toLowerCase() === 'shorts') {
      if (isShortsDisabled) {
        if (chip.style.display !== 'none') {
          chip.style.setProperty('display', 'none', 'important');
        }
      } else {
        chip.style.removeProperty('display');
      }
    }
  });
}

function cleanSearchGridGaps() {
  updateShortsChipsState();

  if (!isSearchRowEnabled) return;
  if (!window.location.pathname.startsWith('/results')) return;

  // Hide non-contents children (#header, #spinner) and shelves that break the multi-column grid
  const nonContents = document.querySelectorAll('ytd-two-column-search-results-renderer ytd-item-section-renderer > :not(#contents)');
  nonContents.forEach((el) => {
    if (el.style.display !== 'none') {
      el.style.setProperty('display', 'none', 'important');
    }
  });

  const shelves = document.querySelectorAll('ytd-two-column-search-results-renderer :is(ytd-shelf-renderer, ytd-reel-shelf-renderer, ytd-horizontal-card-list-renderer, grid-shelf-view-model)');
  shelves.forEach((shelf) => {
    if (shelf.style.display !== 'none') {
      shelf.style.setProperty('display', 'none', 'important');
    }
  });
}
