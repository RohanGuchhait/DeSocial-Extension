// DeSocial - Autoplay Prevention Module
// Handles disabling auto-play on Desktop & Mobile (m.youtube.com / Android)

let isAutoPlayDisabled = false;
let autoPlayObserver = null;
let autoPlayThrottle = null;

function enforceDisableAutoPlay() {
  if (!isAutoPlayDisabled) return;

  const desktopToggle = document.querySelector(
    '.ytp-autonav-toggle-button[aria-checked="true"], ' +
    'button[data-tooltip-target-id="ytp-autonav-toggle-button"][aria-checked="true"], ' +
    '.ytp-button[data-tooltip-target-id="ytp-autonav-toggle-button"][aria-checked="true"]'
  );
  if (desktopToggle) {
    desktopToggle.click();
    console.log('[DeSocial] Switched Desktop autoplay toggle to OFF');
  }

  const mobileToggle = document.querySelector(
    '.ytwAutonavToggleButtonHost button[aria-pressed="true"], ' +
    '.ytwAutonavToggleButtonHost button[aria-checked="true"], ' +
    '.ytwAutonavToggleButtonHost input[type="checkbox"]:checked, ' +
    'ytm-autonav-toggle-button-renderer button[aria-pressed="true"], ' +
    'ytm-autonav-toggle-button-renderer button[aria-checked="true"]'
  );
  if (mobileToggle) {
    mobileToggle.click();
    console.log('[DeSocial] Switched Mobile autoplay toggle to OFF');
  }

  const cancelBtn = document.querySelector(
    '.ytp-autonav-endscreen-button-cancel, ' +
    '.autonav-endscreen-cancel-button, ' +
    '.ytm-autonav-endscreen-cancel-button'
  );
  if (cancelBtn) {
    cancelBtn.click();
    console.log('[DeSocial] Cancelled next video countdown');
  }

  // Re-enforce after video ends in case YouTube triggers an end-screen countdown
  const videoElements = document.querySelectorAll('video');
  videoElements.forEach((video) => {
    if (!video.__desocialAutoplayHooked) {
      video.__desocialAutoplayHooked = true;
      video.addEventListener('ended', () => {
        if (isAutoPlayDisabled) {
          enforceDisableAutoPlay();
          setTimeout(enforceDisableAutoPlay, 300);
          setTimeout(enforceDisableAutoPlay, 1000);
        }
      });
    }
  });
}

function throttledEnforceAutoPlay() {
  if (autoPlayThrottle || document.hidden) return;
  autoPlayThrottle = setTimeout(() => {
    autoPlayThrottle = null;
    if (!document.hidden) {
      enforceDisableAutoPlay();
    }
  }, 250);
}

function startAutoPlayObserver() {
  if (autoPlayObserver) return;
  autoPlayObserver = new MutationObserver(() => {
    throttledEnforceAutoPlay();
  });
  const target = document.body || document.documentElement;
  if (target) {
    autoPlayObserver.observe(target, { childList: true, subtree: true });
  }
}

function stopAutoPlayObserver() {
  if (autoPlayObserver) {
    autoPlayObserver.disconnect();
    autoPlayObserver = null;
  }
  if (autoPlayThrottle) {
    clearTimeout(autoPlayThrottle);
    autoPlayThrottle = null;
  }
}

function updateAutoPlayState(enabled) {
  isAutoPlayDisabled = enabled;
  if (isAutoPlayDisabled) {
    enforceDisableAutoPlay();
    startAutoPlayObserver();
  } else {
    stopAutoPlayObserver();
  }
}
