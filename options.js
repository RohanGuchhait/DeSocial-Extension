// Options Page JS for DeSocial

const api = typeof browser !== 'undefined' ? browser : chrome;

document.addEventListener('DOMContentLoaded', () => {
  const navItems = document.querySelectorAll('.nav-item[data-tab]:not(.disabled)');
  const tabContents = document.querySelectorAll('.tab-content');
  const allSwitches = document.querySelectorAll('.switch input[type="checkbox"]:not([id^="preset_"])');
  const btnPresetDistractions = document.getElementById('btn-preset-distractions');
  const btnPresetCustomization = document.getElementById('btn-preset-customization');
  const btnContentBlockerMaster = document.getElementById('btn-content-blocker-master');

  const ALL_DISTRACTION_KEYS = [
    'distractions_shorts',
    'distractions_recommendation_basic',
    'distractions_recommendation_advance',
    'clean_video_thumbnails',
    'distractions_home',
    'distractions_comment',
    'distractions_live_chat',
    'distractions_auto_play',
    'distractions_search_recommendations',
    'others_bottom_navigation',
    'distractions_redirect_subscriptions',
    'distractions_redirect_channel_videos'
  ];

  const ALL_CUSTOMIZATION_KEYS = [
    'channel_banner',
    'channel_about',
    'channel_subscribe',
    'video_buttons',
    'video_subscribe_and_join',
    'video_previous_next',
    'video_description',
    'advance_search_row',
    'others_minimalist_basic',
    'others_minimalist_advance'
  ];

  function isMobileMode() {
    return window.matchMedia('(max-width: 820px)').matches || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  }

  function getDistractionsRecommendedMap() {
    const isMobile = isMobileMode();
    const map = {};
    ALL_DISTRACTION_KEYS.forEach((k) => {
      map[k] = true;
    });
    // Exclude redirect to subscriptions, clean video thumbnails, bottom navigation, and live chat on desktop & mobile
    map['distractions_redirect_subscriptions'] = false;
    map['clean_video_thumbnails'] = false;
    map['others_bottom_navigation'] = false;
    map['distractions_live_chat'] = false;
    // On mobile mode, also exclude recommendation (advance) and redirect to channel videos
    if (isMobile) {
      map['distractions_recommendation_advance'] = false;
      map['distractions_redirect_channel_videos'] = false;
    }
    return map;
  }

  function getCustomizationRecommendedMap() {
    const isMobile = isMobileMode();
    const map = {};
    ALL_CUSTOMIZATION_KEYS.forEach((k) => {
      map[k] = true;
    });
    // Exclude search row for both desktop and mobile
    map['advance_search_row'] = false;
    // On mobile mode, also exclude Buttons, Subscribe and Join
    if (isMobile) {
      map['video_buttons'] = false;
      map['video_subscribe_and_join'] = false;
    }
    return map;
  }

  let isContentBlockerEnabled = true;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function updateContentBlockerUI(isEnabled) {
    isContentBlockerEnabled = isEnabled;
    if (btnContentBlockerMaster) {
      btnContentBlockerMaster.classList.toggle('active', isEnabled);
      btnContentBlockerMaster.setAttribute('aria-pressed', String(isEnabled));
      const label = btnContentBlockerMaster.querySelector('.pill-label');
      if (label) label.textContent = isEnabled ? 'Enabled' : 'Disabled';
    }

    const contentBlockerSection = document.getElementById('tab-content_blocker');
    if (contentBlockerSection) {
      contentBlockerSection.classList.toggle('content-blocker-section-disabled', !isEnabled);
    }

    ['channel-input', 'btn-add-channel', 'video-input', 'btn-add-video', 'title-input', 'btn-add-title'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.disabled = !isEnabled;
    });

    updateDeSocialScoreUI();
  }

  function updateDeSocialScoreUI() {
    if (typeof OPTION_SCORES === 'undefined' || typeof SCORE_TIERS === 'undefined') return;

    let totalScore = 0;

    allSwitches.forEach((sw) => {
      if (sw.checked && OPTION_SCORES[sw.id] !== undefined) {
        totalScore += OPTION_SCORES[sw.id];
      }
    });

    if (btnContentBlockerMaster && btnContentBlockerMaster.classList.contains('active') && OPTION_SCORES['content_blocker_enabled'] !== undefined) {
      totalScore += OPTION_SCORES['content_blocker_enabled'];
    }

    let currentTier = SCORE_TIERS[0];
    for (let i = 0; i < SCORE_TIERS.length; i++) {
      if (totalScore >= SCORE_TIERS[i].min) {
        currentTier = SCORE_TIERS[i];
      }
    }

    const ptsEl = document.getElementById('desocial-score-points');
    const tierIconEl = document.getElementById('tier-icon');
    const tierLabelEl = document.getElementById('tier-label');
    const fillEl = document.getElementById('score-progress-bar-fill');
    const percentEl = document.getElementById('desocial-score-percent');

    const maxCap = 150;
    const displayScore = Math.min(totalScore, maxCap);
    const pct = Math.min(100, Math.round((displayScore / maxCap) * 100));

    if (ptsEl) ptsEl.textContent = `${displayScore} / ${maxCap}`;
    if (tierIconEl) {
      tierIconEl.style.backgroundColor = currentTier.color;
      tierIconEl.style.boxShadow = `0 0 8px ${currentTier.color}`;
    }
    if (tierLabelEl) tierLabelEl.textContent = currentTier.label;

    if (fillEl) {
      fillEl.style.width = `${pct}%`;
      fillEl.style.backgroundColor = currentTier.color;
    }

    if (percentEl) {
      percentEl.textContent = `${pct}%`;
      percentEl.style.color = currentTier.color;
    }
  }

  function updatePresetToggleStates() {
    if (btnPresetDistractions) {
      const recDist = getDistractionsRecommendedMap();
      let matchesDist = true;
      for (const k of ALL_DISTRACTION_KEYS) {
        const sw = document.getElementById(k);
        const isChecked = sw ? sw.checked : false;
        if (isChecked !== recDist[k]) {
          matchesDist = false;
          break;
        }
      }
      btnPresetDistractions.classList.toggle('active', matchesDist);
      btnPresetDistractions.setAttribute('aria-pressed', String(matchesDist));
    }

    if (btnPresetCustomization) {
      const recCust = getCustomizationRecommendedMap();
      let matchesCust = true;
      for (const k of ALL_CUSTOMIZATION_KEYS) {
        const sw = document.getElementById(k);
        const isChecked = sw ? sw.checked : false;
        if (isChecked !== recCust[k]) {
          matchesCust = false;
          break;
        }
      }
      btnPresetCustomization.classList.toggle('active', matchesCust);
      btnPresetCustomization.setAttribute('aria-pressed', String(matchesCust));
    }

    updateDeSocialScoreUI();
  }

  // Group cards intended for the other platform at the bottom of each tab
  const platformCards = Array.from(document.querySelectorAll('.filter-card[data-platform]')).map((card) => {
    const anchor = document.createComment('platform-card-anchor');
    card.parentNode.insertBefore(anchor, card);
    return {
      card,
      anchor,
      platform: card.getAttribute('data-platform'),
      tabSection: card.closest('.tab-content')
    };
  });

  function updatePlatformMiscGroups() {
    const isMobile = isMobileMode();
    const otherPlatform = isMobile ? 'desktop' : 'mobile';
    const headingText = isMobile ? 'Desktop-only options' : 'Mobile-only options';

    const sections = new Set(platformCards.map((item) => item.tabSection).filter(Boolean));
    sections.forEach((section) => {
      let group = section.querySelector('.platform-misc-group');
      if (!group) {
        group = document.createElement('div');
        group.className = 'customization-group platform-misc-group';
        group.innerHTML =
          '<button type="button" class="platform-misc-toggle" aria-expanded="false">' +
            '<span class="platform-misc-label"></span>' +
            '<svg class="platform-misc-chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              '<polyline points="6 9 12 15 18 9"></polyline>' +
            '</svg>' +
          '</button>' +
          '<div class="cards-grid platform-misc-grid"></div>';
        const toggleBtn = group.querySelector('.platform-misc-toggle');
        toggleBtn.addEventListener('click', () => {
          const expanded = group.classList.toggle('expanded');
          toggleBtn.setAttribute('aria-expanded', String(expanded));
        });
        section.appendChild(group);
      }
      const labelEl = group.querySelector('.platform-misc-label');
      const gridEl = group.querySelector('.platform-misc-grid');
      labelEl.textContent = headingText;

      let count = 0;
      platformCards.forEach((item) => {
        if (item.tabSection !== section) return;
        if (item.platform === otherPlatform) {
          gridEl.appendChild(item.card);
          count++;
        } else if (item.anchor.parentNode) {
          item.anchor.parentNode.insertBefore(item.card, item.anchor.nextSibling);
        }
      });

      group.style.display = count > 0 ? '' : 'none';
    });
  }

  updatePlatformMiscGroups();
  window.addEventListener('resize', () => {
    updatePlatformMiscGroups();
    updatePresetToggleStates();
  });

  // Load saved settings from api.storage.local
  const switchKeys = Array.from(allSwitches).map(sw => sw.id).concat('content_blocker_enabled');
  api.storage.local.get(switchKeys, (result) => {
    allSwitches.forEach((sw) => {
      sw.checked = result[sw.id] === true;
    });
    updateContentBlockerUI(result.content_blocker_enabled !== false);
    updatePresetToggleStates();
  });

  // One-time legacy key migration (runs only once per install, guarded by a flag)
  api.storage.local.get('legacy_migrated_v2', (migData) => {
    if (migData.legacy_migrated_v2) return; // Already migrated — skip all extra round-trips

    const LEGACY_MAP = {
      'others_minimalist':         { newKey: 'others_minimalist_basic' },
      'video_subscribe':           { newKey: 'video_subscribe_and_join' },
      'distractions_search':       { newKey: 'distractions_search_recommendations' },
      'distractions_mixes':        { newKey: 'distractions_search_annoyances' },
      'advance_clean_thumbnail':   { newKey: 'clean_video_thumbnails' }
    };
    const legacyKeys = Object.keys(LEGACY_MAP);

    api.storage.local.get(legacyKeys, (legacyData) => {
      const updates = { legacy_migrated_v2: true };
      const toRemove = [];

      legacyKeys.forEach((oldKey) => {
        if (legacyData[oldKey] !== undefined) {
          const { newKey } = LEGACY_MAP[oldKey];
          updates[newKey] = legacyData[oldKey];
          toRemove.push(oldKey);
        }
      });

      api.storage.local.set(updates, () => {
        if (toRemove.length > 0) {
          api.storage.local.remove(toRemove, () => {
            // Re-load switches with migrated values
            api.storage.local.get(Array.from(allSwitches).map(sw => sw.id), (fresh) => {
              allSwitches.forEach((sw) => {
                if (fresh[sw.id] !== undefined) sw.checked = fresh[sw.id];
              });
              updatePresetToggleStates();
            });
          });
        }
      });
    });
  });

  const contentBody = document.querySelector('.content-body');
  const tabScrollPositions = {};
  let activeTabName = 'distractions';

  navItems.forEach((item) => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const targetTab = item.getAttribute('data-tab');
      if (targetTab === activeTabName) {
        if (isMobileMode()) {
          if (targetTab === 'distractions' && btnPresetDistractions) {
            const willEnable = !btnPresetDistractions.classList.contains('active');
            btnPresetDistractions.click();
            showToast(willEnable ? 'Recommended enabled' : 'Distractions disabled');
          } else if (targetTab === 'customization' && btnPresetCustomization) {
            const willEnable = !btnPresetCustomization.classList.contains('active');
            btnPresetCustomization.click();
            showToast(willEnable ? 'Recommended enabled' : 'Customization disabled');
          } else if (targetTab === 'content_blocker' && btnContentBlockerMaster) {
            const willEnable = !isContentBlockerEnabled;
            btnContentBlockerMaster.click();
            showToast(willEnable ? 'Content Blocker enabled' : 'Content Blocker disabled');
          }
        }
        return;
      }

      if (contentBody) {
        tabScrollPositions[activeTabName] = contentBody.scrollTop;
      }

      navItems.forEach(nav => nav.classList.remove('active'));
      tabContents.forEach(content => content.classList.remove('active'));

      item.classList.add('active');
      const activeContent = document.getElementById(`tab-${targetTab}`);
      if (activeContent) {
        activeContent.classList.add('active');
      }

      activeTabName = targetTab;
      if (contentBody) {
        contentBody.scrollTop = tabScrollPositions[targetTab] || 0;
      }
      updatePresetToggleStates();
    });
  });

  // Listen to toggle switch changes
  allSwitches.forEach((sw) => {
    sw.addEventListener('change', (e) => {
      const key = e.target.id;
      const isChecked = e.target.checked;
      api.storage.local.set({ [key]: isChecked }, () => {
        updatePresetToggleStates();
      });
    });
  });

  // Listen to Distractions Recommended Preset button
  if (btnPresetDistractions) {
    btnPresetDistractions.addEventListener('click', () => {
      const isCurrentlyActive = btnPresetDistractions.classList.contains('active');
      const enable = !isCurrentlyActive;
      const recMap = getDistractionsRecommendedMap();
      const updates = {};
      ALL_DISTRACTION_KEYS.forEach((k) => {
        const targetVal = enable ? recMap[k] : false;
        const sw = document.getElementById(k);
        if (sw) sw.checked = targetVal;
        updates[k] = targetVal;
      });
      api.storage.local.set(updates, () => {
        updatePresetToggleStates();
      });
    });
  }

  // Listen to Customization Recommended Preset button
  if (btnPresetCustomization) {
    btnPresetCustomization.addEventListener('click', () => {
      const isCurrentlyActive = btnPresetCustomization.classList.contains('active');
      const enable = !isCurrentlyActive;
      const recMap = getCustomizationRecommendedMap();
      const updates = {};
      ALL_CUSTOMIZATION_KEYS.forEach((k) => {
        const targetVal = enable ? recMap[k] : false;
        const sw = document.getElementById(k);
        if (sw) sw.checked = targetVal;
        updates[k] = targetVal;
      });
      api.storage.local.set(updates, () => {
        updatePresetToggleStates();
      });
    });
  }

  // Listen to Content Blocker Master button
  if (btnContentBlockerMaster) {
    btnContentBlockerMaster.addEventListener('click', () => {
      const targetVal = !isContentBlockerEnabled;
      api.storage.local.set({ content_blocker_enabled: targetVal }, () => {
        updateContentBlockerUI(targetVal);
      });
    });
  }

  // Content Blocker tab logic

  // Subtab switching (Channel vs Video)
  const subtabButtons = document.querySelectorAll('.subtab-btn');
  const subtabPanels = document.querySelectorAll('.subtab-panel');

  subtabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-subtab');
      subtabButtons.forEach(b => b.classList.remove('active'));
      subtabPanels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const panel = document.getElementById(`subtab-${target}-content`);
      if (panel) {
        panel.classList.add('active');
      }
    });
  });

  function parseChannelInput(rawInput) {
    const trimmed = (rawInput || '').trim();
    if (!trimmed) return null;

    let channelId = '';
    let handle = '';
    let name = '';

    const urlChannelMatch = trimmed.match(/\/channel\/(UC[a-zA-Z0-9_-]{22})/i);
    const urlHandleMatch = trimmed.match(/\/@([a-zA-Z0-9_.-]+)/);
    const urlCustomMatch = trimmed.match(/\/(?:c|user)\/([a-zA-Z0-9_.-]+)/i);

    if (urlChannelMatch) {
      channelId = urlChannelMatch[1];
    } else if (urlHandleMatch) {
      handle = '@' + urlHandleMatch[1];
    } else if (urlCustomMatch) {
      name = urlCustomMatch[1];
      handle = '@' + urlCustomMatch[1].toLowerCase();
    } else if (trimmed.startsWith('UC') && trimmed.length === 24) {
      channelId = trimmed;
    } else if (trimmed.startsWith('@')) {
      handle = trimmed.split(/[\s/?#]/)[0];
      if (handle.length <= 1) return null;
    } else {
      name = trimmed;
      handle = '@' + trimmed.toLowerCase().replace(/\s+/g, '');
    }

    const display = handle || channelId || name;
    const id = channelId || display.toLowerCase();
    const type = channelId ? 'channelId' : (urlCustomMatch ? 'custom' : 'handle');

    return {
      id,
      type,
      value: id,
      display,
      channelId,
      handle,
      name
    };
  }

  function parseVideoInput(input) {
    input = (input || '').trim();
    if (!input) return null;

    // Check direct 11-char Video ID
    if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
      return {
        id: input,
        videoId: input,
        display: input,
        raw: input
      };
    }

    // Check URL or string containing video ID
    const match = input.match(/(?:[?&]v=|\/watch\?v=|\/shorts\/|\/embed\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (match && match[1]) {
      return {
        id: match[1],
        videoId: match[1],
        display: match[1],
        raw: input
      };
    }

    return null;
  }

  function showToast(message) {
    let toast = document.getElementById('desocial-options-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'desocial-options-toast';
      toast.style.cssText =
        'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);' +
        'background:rgba(20,20,24,0.92);color:#FAFAFA;font-family:sans-serif;' +
        'font-size:13px;font-weight:600;padding:8px 16px;border-radius:999px;' +
        'pointer-events:none;z-index:2147483647;opacity:0;transition:opacity 0.18s ease;';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.opacity = '1';
    clearTimeout(toast.__hideTimer);
    toast.__hideTimer = setTimeout(() => {
      toast.style.opacity = '0';
    }, 2000);
  }

  const channelInput = document.getElementById('channel-input');
  const btnAddChannel = document.getElementById('btn-add-channel');
  const channelListEl = document.getElementById('channel-list');
  const channelEmptyState = document.getElementById('channel-empty-state');
  const channelCountBadge = document.getElementById('channel-count-badge');
  const btnClearChannels = document.getElementById('btn-clear-channels');

  let blockedChannels = [];

  // Material 3 Dialog Controller
  const dialogBackdrop = document.getElementById('desocial-dialog-backdrop');
  const dialogTitleEl = document.getElementById('dialog-title');
  const dialogMessageEl = document.getElementById('dialog-message');
  const dialogBtnNegative = document.getElementById('dialog-btn-negative');
  const dialogBtnPositive = document.getElementById('dialog-btn-positive');
  let dialogCallbacks = { onNegative: null, onPositive: null };

  function closeDialog() {
    if (!dialogBackdrop) return;
    dialogBackdrop.classList.remove('open');
    dialogBackdrop.setAttribute('aria-hidden', 'true');
    dialogCallbacks = { onNegative: null, onPositive: null };
  }

  function openDialog({ title, message, negativeText = '', positiveText, isDanger = false, onNegative = null, onPositive = null }) {
    if (!dialogBackdrop) return;
    dialogTitleEl.textContent = title;
    dialogMessageEl.textContent = message;
    if (negativeText) {
      dialogBtnNegative.textContent = negativeText;
      dialogBtnNegative.style.display = '';
    } else {
      dialogBtnNegative.style.display = 'none';
    }
    dialogBtnPositive.textContent = positiveText;
    dialogBtnPositive.classList.toggle('dialog-btn-danger', isDanger);
    dialogBtnPositive.classList.toggle('dialog-btn-primary', !isDanger);
    dialogCallbacks = { onNegative, onPositive };
    dialogBackdrop.classList.add('open');
    dialogBackdrop.setAttribute('aria-hidden', 'false');
    dialogBtnPositive.focus();
  }

  const warnTooltip = document.createElement('div');
  warnTooltip.className = 'warn-tooltip';
  warnTooltip.setAttribute('role', 'tooltip');
  document.body.appendChild(warnTooltip);
  let activeWarnBtn = null;

  function showWarnTooltip(btn) {
    const msg = btn.getAttribute('data-warn-msg') || '';
    if (!msg) return;
    activeWarnBtn = btn;
    warnTooltip.textContent = msg;
    warnTooltip.classList.add('visible');

    const rect = btn.getBoundingClientRect();
    const tipRect = warnTooltip.getBoundingClientRect();
    const margin = 12;

    let left = rect.left + (rect.width / 2) - (tipRect.width / 2);
    left = Math.max(margin, Math.min(left, window.innerWidth - tipRect.width - margin));

    let top = rect.top - tipRect.height - 8;
    if (top < margin) {
      top = rect.bottom + 8;
    }

    warnTooltip.style.left = `${left}px`;
    warnTooltip.style.top = `${top}px`;
  }

  function hideWarnTooltip() {
    activeWarnBtn = null;
    warnTooltip.classList.remove('visible');
  }

  document.querySelectorAll('.warn-badge').forEach((btn) => {
    btn.addEventListener('mouseenter', () => showWarnTooltip(btn));
    btn.addEventListener('mouseleave', hideWarnTooltip);
    btn.addEventListener('focus', () => showWarnTooltip(btn));
    btn.addEventListener('blur', hideWarnTooltip);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeWarnBtn === btn) {
        hideWarnTooltip();
      } else {
        showWarnTooltip(btn);
      }
    });
  });

  document.addEventListener('click', (e) => {
    if (activeWarnBtn && !e.target.closest('.warn-badge')) {
      hideWarnTooltip();
    }
  });
  if (contentBody) {
    contentBody.addEventListener('scroll', hideWarnTooltip, { passive: true });
  }

  if (dialogBackdrop) {
    dialogBackdrop.addEventListener('click', (e) => {
      if (e.target === dialogBackdrop) closeDialog();
    });
    dialogBtnNegative.addEventListener('click', () => {
      const cb = dialogCallbacks.onNegative;
      closeDialog();
      if (cb) cb();
    });
    dialogBtnPositive.addEventListener('click', () => {
      const cb = dialogCallbacks.onPositive;
      closeDialog();
      if (cb) cb();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dialogBackdrop.classList.contains('open')) {
        closeDialog();
      }
    });
  }

  function promptMultipleEntries(count, onSeparate, onSingle) {
    openDialog({
      title: 'Add separately?',
      message: `Add these ${count} items separately or keep them as one entry?`,
      negativeText: 'Keep as one',
      positiveText: 'Add separately',
      onNegative: onSingle,
      onPositive: onSeparate
    });
  }

  function renderChannels() {
    channelListEl.innerHTML = '';
    const query = (channelInput.value || '').trim().toLowerCase();
    const matched = blockedChannels
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => {
        if (!query) return true;
        return (item.display || '').toLowerCase().includes(query) ||
               (item.handle || '').toLowerCase().includes(query) ||
               (item.name || '').toLowerCase().includes(query) ||
               (item.channelId || '').toLowerCase().includes(query) ||
               (item.value || '').toLowerCase().includes(query);
      });

    channelCountBadge.textContent = matched.length;

    if (matched.length === 0) {
      channelEmptyState.textContent = (blockedChannels.length > 0 && query)
        ? 'No matching entries'
        : "No blocked channels yet.\nBlock from YouTube's 3-dot menu or add above.";
      channelEmptyState.style.display = 'block';
      btnClearChannels.style.display = 'none';
      return;
    }

    channelEmptyState.style.display = 'none';
    btnClearChannels.style.display = query ? 'none' : 'block';

    matched.forEach(({ item, index }) => {
      const card = document.createElement('div');
      card.className = 'blocked-item-card';

      let mainTitle = '';
      if (item.handle) {
        mainTitle = item.handle.startsWith('@') ? item.handle : '@' + item.handle;
      } else if (item.display && item.display.startsWith('@')) {
        mainTitle = item.display;
      } else if (item.name) {
        mainTitle = '@' + item.name.toLowerCase().replace(/\s+/g, '');
      } else if (item.display && !item.display.startsWith('UC')) {
        mainTitle = item.display.startsWith('@') ? item.display : '@' + item.display.toLowerCase().replace(/\s+/g, '');
      } else if (item.value && !item.value.startsWith('UC') && !item.value.startsWith('uc')) {
        mainTitle = item.value.startsWith('@') ? item.value : '@' + item.value.toLowerCase().replace(/\s+/g, '');
      } else {
        mainTitle = item.display || item.value || item.id || '';
      }

      const dateStr = item.addedAt ? new Date(item.addedAt).toLocaleDateString() : '';
      const subText = dateStr ? 'Added ' + dateStr : '';

      const safeTitle = escapeHtml(mainTitle);
      const safeSub = escapeHtml(subText);

      card.innerHTML = `
        <div class="item-left">
          <div class="item-icon-wrap">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M12,12c2.21,0 4,-1.79 4,-4s-1.79,-4 -4,-4 -4,1.79 -4,4 1.79,4 4,4zM12,14c-2.67,0 -8,1.34 -8,4v1c0,0.55 0.45,1 1,1h14c0.55,0 1,-0.45 1,-1v-1c0,-2.66 -5.33,-4 -8,-4z"/>
            </svg>
          </div>
          <div class="item-text-info">
            <div class="item-display-title" title="${safeTitle}">${safeTitle}</div>
            <div class="item-display-sub">${safeSub}</div>
          </div>
        </div>
        <button type="button" class="btn-remove-item" title="Unblock channel" data-index="${index}">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      `;

      card.querySelector('.btn-remove-item').addEventListener('click', () => {
        removeChannel(index);
      });

      channelListEl.appendChild(card);
    });
  }

  function addChannelsBatch(entries) {
    let added = 0;
    let valid = 0;
    const now = Date.now();

    entries.forEach((raw) => {
      const parsed = parseChannelInput(raw);
      if (!parsed) return;
      valid++;

      const targetV = (parsed.value || '').toLowerCase();
      const targetH = (parsed.handle || '').toLowerCase();
      const exists = blockedChannels.some(item => {
        const v = (item.value || item.id || '').toLowerCase();
        const h = (item.handle || '').toLowerCase();
        const d = (item.display || '').toLowerCase();
        return (v && (v === targetV || v === targetH)) ||
               (h && (h === targetV || h === targetH)) ||
               (d && (d === targetV || d === targetH));
      });
      if (exists) return;

      parsed.addedAt = now;
      blockedChannels.unshift(parsed);
      added++;
    });

    if (valid === 0) {
      showToast('Enter a valid channel @handle, URL, or name.');
      return;
    }
    if (added === 0) {
      showToast('Already in blocked list');
      return;
    }

    api.storage.local.set({ blocked_channels: blockedChannels }, () => {
      channelInput.value = '';
      showToast(added === 1 ? `Blocked ${blockedChannels[0].display}` : `Blocked ${added} channels`);
      renderChannels();
    });
  }

  function addChannel() {
    const rawVal = (channelInput.value || '').trim();
    if (!rawVal) return;

    const tokens = rawVal.split(/\s+/);
    if (tokens.length > 1) {
      promptMultipleEntries(
        tokens.length,
        () => addChannelsBatch(tokens),
        () => addChannelsBatch([rawVal])
      );
    } else {
      addChannelsBatch([rawVal]);
    }
  }

  function removeChannel(index) {
    const removed = blockedChannels.splice(index, 1)[0];
    api.storage.local.set({ blocked_channels: blockedChannels }, () => {
      showToast(`Unblocked ${removed ? (removed.handle || removed.display || 'channel') : 'channel'}`);
      renderChannels();
    });
  }

  function clearAllChannels() {
    if (!blockedChannels.length) return;
    openDialog({
      title: 'Clear all Channels?',
      message: 'This will unblock every entry in Channels.',
      negativeText: 'Cancel',
      positiveText: 'Clear',
      isDanger: true,
      onPositive: () => {
        blockedChannels = [];
        api.storage.local.set({ blocked_channels: blockedChannels }, () => {
          showToast('Cleared all channels');
          renderChannels();
        });
      }
    });
  }

  btnAddChannel.addEventListener('click', addChannel);
  channelInput.addEventListener('input', renderChannels);
  channelInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addChannel();
    }
  });
  btnClearChannels.addEventListener('click', clearAllChannels);

  const videoInput = document.getElementById('video-input');
  const btnAddVideo = document.getElementById('btn-add-video');
  const videoListEl = document.getElementById('video-list');
  const videoEmptyState = document.getElementById('video-empty-state');
  const videoCountBadge = document.getElementById('video-count-badge');
  const btnClearVideos = document.getElementById('btn-clear-videos');

  let blockedVideos = [];

  function renderVideos() {
    videoListEl.innerHTML = '';
    const query = (videoInput.value || '').trim().toLowerCase();
    const matched = blockedVideos
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => {
        if (!query) return true;
        return (item.videoId || item.id || '').toLowerCase().includes(query) ||
               (item.title || '').toLowerCase().includes(query);
      });

    videoCountBadge.textContent = matched.length;

    if (matched.length === 0) {
      videoEmptyState.textContent = (blockedVideos.length > 0 && query)
        ? 'No matching entries'
        : "No blocked videos yet.\nBlock from YouTube's 3-dot menu or add above.";
      videoEmptyState.style.display = 'block';
      btnClearVideos.style.display = 'none';
      return;
    }

    videoEmptyState.style.display = 'none';
    btnClearVideos.style.display = query ? 'none' : 'block';

    matched.forEach(({ item, index }) => {
      const card = document.createElement('div');
      card.className = 'blocked-item-card';

      const vId = item.videoId || item.id || '';
      const displayTitle = (item.title && item.title.trim()) ? item.title.trim() : vId;
      const dateStr = item.addedAt ? ('Added ' + new Date(item.addedAt).toLocaleDateString()) : '';
      const subParts = [];
      if (item.title && item.title.trim() && vId) subParts.push(vId);
      if (dateStr) subParts.push(dateStr);
      const subText = subParts.join(' · ');

      const safeTitle = escapeHtml(displayTitle);
      const safeSub = escapeHtml(subText);

      card.innerHTML = `
        <div class="item-left">
          <div class="item-icon-wrap">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M8,6.82v10.36c0,0.79 0.87,1.27 1.54,0.84l8.14,-5.18c0.62,-0.39 0.62,-1.29 0,-1.69L9.54,5.98C8.87,5.55 8,6.03 8,6.82z"/>
            </svg>
          </div>
          <div class="item-text-info">
            <div class="item-display-title" title="${safeTitle}">${safeTitle}</div>
            ${safeSub ? `<div class="item-display-sub">${safeSub}</div>` : ''}
          </div>
        </div>
        <button type="button" class="btn-remove-item" title="Unblock video" data-index="${index}">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      `;

      card.querySelector('.btn-remove-item').addEventListener('click', () => {
        removeVideo(index);
      });

      videoListEl.appendChild(card);
    });
  }

  function addVideo() {
    const rawVal = (videoInput.value || '').trim();
    if (!rawVal) return;

    const tokens = rawVal.split(/\s+/);
    let validCount = 0;
    let addedCount = 0;
    const now = Date.now();

    tokens.forEach((token) => {
      const parsed = parseVideoInput(token);
      if (!parsed) return;
      validCount++;
      if (blockedVideos.some(item => item.videoId === parsed.videoId)) return;

      parsed.addedAt = now;
      blockedVideos.unshift(parsed);
      addedCount++;
    });

    if (validCount === 0) {
      showToast('Enter a valid YouTube video URL or 11-character ID');
      return;
    }
    if (addedCount === 0) {
      showToast('Already in blocked list');
      return;
    }

    api.storage.local.set({ blocked_videos: blockedVideos }, () => {
      videoInput.value = '';
      showToast(addedCount === 1 ? 'Video blocked' : `Blocked ${addedCount} videos`);
      renderVideos();
    });
  }

  function removeVideo(index) {
    const removed = blockedVideos.splice(index, 1)[0];
    api.storage.local.set({ blocked_videos: blockedVideos }, () => {
      showToast(`Unblocked ${removed ? removed.videoId : 'video'}`);
      renderVideos();
    });
  }

  function clearAllVideos() {
    if (!blockedVideos.length) return;
    openDialog({
      title: 'Clear all Videos?',
      message: 'This will unblock every entry in Videos.',
      negativeText: 'Cancel',
      positiveText: 'Clear',
      isDanger: true,
      onPositive: () => {
        blockedVideos = [];
        api.storage.local.set({ blocked_videos: blockedVideos }, () => {
          showToast('Cleared all videos');
          renderVideos();
        });
      }
    });
  }

  btnAddVideo.addEventListener('click', addVideo);
  videoInput.addEventListener('input', renderVideos);
  videoInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addVideo();
    }
  });
  btnClearVideos.addEventListener('click', clearAllVideos);

  const titleInput = document.getElementById('title-input');
  const btnAddTitle = document.getElementById('btn-add-title');
  const titleListEl = document.getElementById('title-list');
  const titleEmptyState = document.getElementById('title-empty-state');
  const titleCountBadge = document.getElementById('title-count-badge');
  const btnClearTitles = document.getElementById('btn-clear-titles');

  let blockedTitles = [];

  function renderTitles() {
    if (!titleListEl) return;
    titleListEl.innerHTML = '';
    const query = (titleInput.value || '').trim().toLowerCase();
    const matched = blockedTitles
      .map((entry, index) => ({ entry, index }))
      .filter(({ entry }) => {
        if (!query) return true;
        const kw = typeof entry === 'string' ? entry : (entry.keyword || entry.text || '');
        return kw.toLowerCase().includes(query);
      });

    titleCountBadge.textContent = matched.length;

    if (matched.length === 0) {
      titleEmptyState.textContent = (blockedTitles.length > 0 && query)
        ? 'No matching entries'
        : 'No blocked title keywords yet.\nAdd a word or phrase above to hide matching videos.';
      titleEmptyState.style.display = 'block';
      btnClearTitles.style.display = 'none';
      return;
    }

    titleEmptyState.style.display = 'none';
    btnClearTitles.style.display = query ? 'none' : 'block';

    matched.forEach(({ entry, index }) => {
      const keyword = typeof entry === 'string' ? entry : (entry.keyword || entry.text || '');
      const addedAt = typeof entry === 'object' && entry.addedAt ? entry.addedAt : null;
      const dateStr = addedAt ? ('Added ' + new Date(addedAt).toLocaleDateString()) : '';
      const safeKeyword = escapeHtml(keyword);
      const safeSub = escapeHtml(dateStr);

      const card = document.createElement('div');
      card.className = 'blocked-item-card';
      card.innerHTML = `
        <div class="item-left">
          <div class="item-icon-wrap">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M5,5c-0.55,0 -1,0.45 -1,1s0.45,1 1,1h6v11c0,0.55 0.45,1 1,1s1,-0.45 1,-1V7h6c0.55,0 1,-0.45 1,-1s-0.45,-1 -1,-1H5z"/>
            </svg>
          </div>
          <div class="item-text-info">
            <div class="item-display-title" title="${safeKeyword}">${safeKeyword}</div>
            ${safeSub ? `<div class="item-display-sub">${safeSub}</div>` : ''}
          </div>
        </div>
        <button type="button" class="btn-remove-item" title="Remove keyword" data-index="${index}">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      `;

      card.querySelector('.btn-remove-item').addEventListener('click', () => {
        removeTitle(index);
      });

      titleListEl.appendChild(card);
    });
  }

  function addTitlesBatch(entries) {
    let added = 0;
    const now = Date.now();

    entries.forEach((raw) => {
      const keyword = (raw || '').trim();
      if (!keyword) return;
      const exists = blockedTitles.some((entry) => {
        const existing = typeof entry === 'string' ? entry : (entry.keyword || entry.text || '');
        return existing.toLowerCase() === keyword.toLowerCase();
      });
      if (exists) return;

      blockedTitles.unshift({ keyword, addedAt: now });
      added++;
    });

    if (added === 0) {
      showToast('Already in blocked list');
      return;
    }

    api.storage.local.set({ blocked_titles: blockedTitles }, () => {
      titleInput.value = '';
      showToast(added === 1 ? `Blocked "${blockedTitles[0].keyword}"` : `Blocked ${added} titles`);
      renderTitles();
    });
  }

  function addTitle() {
    const rawVal = (titleInput.value || '').trim();
    if (!rawVal) return;

    const tokens = rawVal.split(/\s+/);
    if (tokens.length > 1) {
      promptMultipleEntries(
        tokens.length,
        () => addTitlesBatch(tokens),
        () => addTitlesBatch([rawVal])
      );
    } else {
      addTitlesBatch([rawVal]);
    }
  }

  function removeTitle(index) {
    const removed = blockedTitles.splice(index, 1)[0];
    const label = typeof removed === 'string' ? removed : (removed?.keyword || 'keyword');
    api.storage.local.set({ blocked_titles: blockedTitles }, () => {
      showToast(`Removed "${label}"`);
      renderTitles();
    });
  }

  function clearAllTitles() {
    if (!blockedTitles.length) return;
    openDialog({
      title: 'Clear all Titles?',
      message: 'This will unblock every entry in Titles.',
      negativeText: 'Cancel',
      positiveText: 'Clear',
      isDanger: true,
      onPositive: () => {
        blockedTitles = [];
        api.storage.local.set({ blocked_titles: blockedTitles }, () => {
          showToast('Cleared all titles');
          renderTitles();
        });
      }
    });
  }

  if (btnAddTitle) btnAddTitle.addEventListener('click', addTitle);
  if (titleInput) {
    titleInput.addEventListener('input', renderTitles);
    titleInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addTitle();
      }
    });
  }
  if (btnClearTitles) btnClearTitles.addEventListener('click', clearAllTitles);

  // Load existing blocked channels, videos, and titles
  api.storage.local.get(['blocked_channels', 'blocked_videos', 'blocked_titles'], (data) => {
    if (Array.isArray(data.blocked_channels)) {
      blockedChannels = data.blocked_channels.filter(item => {
        const d = (item.display || item.value || item.id || '').toLowerCase();
        return d !== '@unknown' && d !== 'unknown' && d !== '';
      });
      if (blockedChannels.length !== data.blocked_channels.length) {
        api.storage.local.set({ blocked_channels: blockedChannels });
      }
    }
    if (Array.isArray(data.blocked_videos)) {
      blockedVideos = data.blocked_videos;
    }
    if (Array.isArray(data.blocked_titles)) {
      blockedTitles = data.blocked_titles;
    }
    renderChannels();
    renderVideos();
    renderTitles();
  });

  // Keep UI in sync with changes from other tabs or YouTube context-menu blocks
  api.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;

    let presetNeedsUpdate = false;

    allSwitches.forEach((sw) => {
      if (changes[sw.id] !== undefined) {
        sw.checked = changes[sw.id].newValue === true;
        presetNeedsUpdate = true;
      }
    });

    if (changes['content_blocker_enabled'] !== undefined) {
      const isEnabled = changes['content_blocker_enabled'].newValue !== false;
      updateContentBlockerUI(isEnabled);
    }

    if (changes['blocked_channels'] !== undefined) {
      const raw = Array.isArray(changes['blocked_channels'].newValue) ? changes['blocked_channels'].newValue : [];
      blockedChannels = raw.filter(item => {
        const d = (item.display || item.value || item.id || '').toLowerCase();
        return d !== '@unknown' && d !== 'unknown' && d !== '';
      });
      renderChannels();
    }

    if (changes['blocked_videos'] !== undefined) {
      blockedVideos = Array.isArray(changes['blocked_videos'].newValue) ? changes['blocked_videos'].newValue : [];
      renderVideos();
    }

    if (changes['blocked_titles'] !== undefined) {
      blockedTitles = Array.isArray(changes['blocked_titles'].newValue) ? changes['blocked_titles'].newValue : [];
      renderTitles();
    }

    if (presetNeedsUpdate) {
      updatePresetToggleStates();
    }
  });
});
