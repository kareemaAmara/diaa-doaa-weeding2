/* =========================================================
   Diaa & Doaa Wedding Invitation — Interactive Flow
   1. invitation1 (wax seal) -> Video screen + Song 1
   2. "ادخل للدعوة" button -> invitation2 + Song 2 (looped)
   3. Live countdown to Saturday, Jan 2, 2027, 4:00 PM Gaza time (UTC+2)
   ========================================================= */

(function () {
  "use strict";

  const body = document.body;
  const inv1Screen = document.getElementById("invitation1");
  const videoScreen = document.getElementById("videoScreen");
  const inv2Screen = document.getElementById("invitation2");

  const waxSealBtn = document.getElementById("waxSealBtn");
  const tapPromptBtn = document.getElementById("tapPromptBtn");
  const enterInvitationBtn = document.getElementById("enterInvitationBtn");
  const audioToggleBtn = document.getElementById("audioToggle");

  const introVideo = document.getElementById("introVideo");
  const song1 = document.getElementById("song1");
  const song2 = document.getElementById("song2");

  const cdDays = document.getElementById("cdDays");
  const cdHours = document.getElementById("cdHours");
  const cdMinutes = document.getElementById("cdMinutes");
  const cdSeconds = document.getElementById("cdSeconds");

  // Wedding date: Saturday, 2 January 2027 at 4:00 PM Gaza time (UTC+2 in January)
  const EVENT_TIMESTAMP = new Date("2027-01-02T16:00:00+02:00").getTime();

  let currentAudio = null;
  let isMuted = false;
  let hasOpenedSeal = false;
  let hasEnteredInv2 = false;
  const activeFades = new WeakMap();

  /* -------------------- Helpers -------------------- */
  function pad2(value) {
    return String(Math.max(0, Math.floor(value))).padStart(2, "0");
  }

  function updateCountdown() {
    const now = Date.now();
    const diff = Math.max(0, EVENT_TIMESTAMP - now);

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    cdDays.textContent = pad2(days);
    cdHours.textContent = pad2(hours);
    cdMinutes.textContent = pad2(minutes);
    cdSeconds.textContent = pad2(seconds);
  }

  function startCountdown() {
    updateCountdown();
    setInterval(updateCountdown, 1000);
  }

  function clearAudioFade(audioEl) {
    if (!audioEl) return;
    const timer = activeFades.get(audioEl);
    if (timer) {
      clearInterval(timer);
      activeFades.delete(audioEl);
    }
  }

  function stopAudioImmediately(audioEl) {
    if (!audioEl) return;
    clearAudioFade(audioEl);
    audioEl.pause();
    audioEl.currentTime = 0;
    audioEl.volume = 1;
  }

  function fadeOutAudio(audioEl, durationMs = 350) {
    if (!audioEl || audioEl.paused) return;
    clearAudioFade(audioEl);
    const startVolume = audioEl.volume;
    const steps = 14;
    const stepTime = durationMs / steps;
    let step = 0;

    const timer = setInterval(() => {
      step += 1;
      const ratio = Math.max(0, 1 - step / steps);
      audioEl.volume = startVolume * ratio;
      if (step >= steps) {
        stopAudioImmediately(audioEl);
      }
    }, stepTime);
    activeFades.set(audioEl, timer);
  }

  function playTrack(audioEl) {
    clearAudioFade(audioEl);
    currentAudio = audioEl;
    audioEl.currentTime = 0;
    audioEl.volume = 1;
    audioEl.muted = isMuted;

    const playPromise = audioEl.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Autoplay may be blocked in rare edge cases; show muted state cleanly
        isMuted = true;
        audioEl.muted = true;
        updateAudioToggleUI();
      });
    }
  }

  function updateAudioToggleUI() {
    audioToggleBtn.classList.toggle("is-muted", isMuted);
    audioToggleBtn.setAttribute("aria-pressed", String(isMuted));
  }

  function showScreen(hideEl, showEl, nextBodyClass, onShown) {
    hideEl.classList.remove("is-active");

    setTimeout(() => {
      hideEl.hidden = true;
      showEl.hidden = false;

      body.classList.remove("state-inv1", "state-video", "state-inv2");
      body.classList.add(nextBodyClass);

      // Force reflow so fade-in transition always runs smoothly
      void showEl.offsetWidth;
      showEl.classList.add("is-active");

      if (typeof onShown === "function") {
        onShown();
      }
    }, 350);
  }

  /* -------------------- Step 1: Open Wax Seal -------------------- */
  function openInvitationVideo() {
    if (hasOpenedSeal) return;
    hasOpenedSeal = true;

    waxSealBtn.classList.add("is-pressed");
    inv1Screen.classList.add("is-opening");

    // Start Song 1 immediately inside the click gesture for reliable autoplay
    stopAudioImmediately(song2);
    playTrack(song1);

    // Prepare video playback inside the same user gesture
    introVideo.currentTime = 0;
    introVideo.muted = true;
    const vidPromise = introVideo.play();
    if (vidPromise && typeof vidPromise.catch === "function") {
      vidPromise.catch(() => {});
    }

    audioToggleBtn.hidden = false;
    updateAudioToggleUI();

    showScreen(inv1Screen, videoScreen, "state-video", () => {
      // Ensure video keeps playing once revealed
      if (introVideo.paused && !introVideo.ended) {
        introVideo.play().catch(() => {});
      }
    });
  }

  /* -------------------- Step 2: Enter invitation2 -------------------- */
  function enterInvitationDetails() {
    if (hasEnteredInv2) return;
    hasEnteredInv2 = true;

    // Fade out Song 1 and immediately start Song 2 inside the user gesture
    fadeOutAudio(song1, 350);
    introVideo.pause();
    playTrack(song2);

    showScreen(videoScreen, inv2Screen, "state-inv2", () => {
      window.scrollTo({ top: 0, behavior: "instant" });
      revealInvitation2Sections();
    });
  }

  /* -------------------- Reveal animations on invitation2 -------------------- */
  function revealInvitation2Sections() {
    const items = inv2Screen.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    items.forEach((el, index) => {
      el.style.transitionDelay = `${index * 90}ms`;
      observer.observe(el);
    });
  }

  /* -------------------- Audio toggle -------------------- */
  audioToggleBtn.addEventListener("click", () => {
    isMuted = !isMuted;
    if (currentAudio) {
      currentAudio.muted = isMuted;
      if (!isMuted && currentAudio.paused) {
        currentAudio.play().catch(() => {});
      }
    }
    updateAudioToggleUI();
  });

  /* -------------------- Highlight CTA when video ends -------------------- */
  introVideo.addEventListener("ended", () => {
    enterInvitationBtn.classList.add("is-highlighted");
  });

  /* -------------------- Event Listeners -------------------- */
  waxSealBtn.addEventListener("click", openInvitationVideo);
  tapPromptBtn.addEventListener("click", openInvitationVideo);
  enterInvitationBtn.addEventListener("click", enterInvitationDetails);

  // Initialize live countdown right away so digits are ready before invitation2 opens
  startCountdown();
})();
