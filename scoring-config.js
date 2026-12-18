// DeSocial - Scoring Configuration
// Easily edit points for each option and score thresholds below

const OPTION_SCORES = {
  // Distraction Options
  'distractions_shorts': 25,
  'distractions_home': 10,
  'distractions_recommendation_basic': 25,
  'distractions_recommendation_advance': 10,
  'clean_video_thumbnails': 20,
  'distractions_comment': 5,
  'distractions_live_chat': 5,
  'distractions_auto_play': 5,
  'distractions_search_recommendations': 5,
  'others_bottom_navigation': 10,
  'distractions_redirect_subscriptions': 5,
  'distractions_redirect_channel_videos': 5,

  // Customization Options
  'channel_banner': 2,
  'channel_about': 2,
  'channel_subscribe': 2,
  'video_buttons': 5,
  'video_subscribe_and_join': 5,
  'video_previous_next': 2,
  'video_description': 2,
  'advance_search_row': 10,
  'others_minimalist_basic': 5,
  'others_minimalist_advance': 5,

  // Content Blocker Master
  'content_blocker_enabled': 30
};

const SCORE_TIERS = [
  { min: 0, max: 49, label: 'Distracted', color: '#EF4444' },
  { min: 50, max: 99, label: 'Balanced', color: '#F97316' },
  { min: 100, max: 149, label: 'Focused', color: '#EAB308' },
  { min: 150, max: Infinity, label: 'Deep Focus', color: '#34D399' }
];
