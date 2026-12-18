// Background Service Worker for DeSocial (Chrome Manifest V3)

const api = typeof browser !== 'undefined' ? browser : chrome;

function getDefaultRecommendedSettings() {
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '');
  return {
    // Distractions (Recommended)
    distractions_shorts: true,
    distractions_recommendation_basic: true,
    distractions_recommendation_advance: !isMobile,
    clean_video_thumbnails: false,
    distractions_home: true,
    distractions_comment: true,
    distractions_live_chat: false,
    distractions_auto_play: true,
    distractions_search_recommendations: true,
    others_bottom_navigation: false,
    distractions_redirect_subscriptions: false,
    distractions_redirect_channel_videos: !isMobile,

    // Customization (Recommended)
    channel_banner: true,
    channel_about: true,
    channel_subscribe: true,
    video_buttons: !isMobile,
    video_subscribe_and_join: !isMobile,
    video_previous_next: true,
    video_description: true,
    advance_search_row: false,
    others_minimalist_basic: true,
    others_minimalist_advance: true,

    // Content Blocker
    content_blocker_enabled: true
  };
}

api.runtime.onInstalled.addListener((details) => {
  if (details && details.reason === 'install') {
    api.storage.local.set(getDefaultRecommendedSettings(), () => {
      if (typeof api.runtime.openOptionsPage === 'function') {
        api.runtime.openOptionsPage();
      }
    });
  }
});

// Always open options page when extension icon is clicked
if (api.action && api.action.onClicked) {
  api.action.onClicked.addListener(() => {
    if (typeof api.runtime.openOptionsPage === 'function') {
      api.runtime.openOptionsPage();
    }
  });
}
