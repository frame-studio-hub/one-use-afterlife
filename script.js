(() => {
  const scrollBar = document.querySelector('#scroll-progress-bar');
  let scrollFrame = 0;
  const updateScrollProgress = () => {
    if (!scrollBar || scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(() => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollBar.style.transform = `scaleX(${Math.min(1, Math.max(0, window.scrollY / maxScroll))})`;
      scrollFrame = 0;
    });
  };
  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener('resize', updateScrollProgress, { passive: true });
  updateScrollProgress();

  const motionToggle = document.querySelector('#motion-toggle');
  const motionToggleLabel = document.querySelector('#motion-toggle-label');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let motionEnabled = !prefersReducedMotion;
  try {
    const savedMotion = window.localStorage.getItem('one-use-motion');
    if (savedMotion !== null) motionEnabled = savedMotion === 'on';
  } catch { /* Local-file privacy settings can block storage. */ }
  let motionIsAllowed = motionEnabled;
  const paintMotionControl = () => {
    motionIsAllowed = motionEnabled;
    document.documentElement.classList.toggle('motion-paused', !motionEnabled);
    motionToggle?.setAttribute('aria-pressed', String(!motionEnabled));
    motionToggle?.setAttribute('aria-label', motionEnabled ? 'Pause motion' : 'Resume motion');
    if (motionToggleLabel) motionToggleLabel.textContent = motionEnabled ? 'MOTION ON' : 'MOTION OFF';
  };
  paintMotionControl();
  motionToggle?.addEventListener('click', () => {
    motionEnabled = !motionEnabled;
    paintMotionControl();
    if (!motionEnabled) {
      document.querySelectorAll('.poster-link, .r-item').forEach(item => {
        item.style.removeProperty('--tilt-x');
        item.style.removeProperty('--tilt-y');
        item.style.removeProperty('--glow-x');
        item.style.removeProperty('--glow-y');
        item.style.removeProperty('--pointer-x');
        item.style.removeProperty('--pointer-y');
      });
    }
    try { window.localStorage.setItem('one-use-motion', motionEnabled ? 'on' : 'off'); } catch { /* Keep this choice for the current page. */ }
  });

  const navigationLinks = [...document.querySelectorAll('.topbar nav a')];
  if (navigationLinks.length) {
    const navigationSections = ['advertisement', 'presentation']
      .map(id => document.getElementById(id))
      .filter(Boolean);
    let navigationFrame = 0;
    const updateActiveNavigation = () => {
      if (navigationFrame) return;
      navigationFrame = window.requestAnimationFrame(() => {
        const marker = window.innerHeight * .42;
        const activeSection = navigationSections.find(section => {
          const bounds = section.getBoundingClientRect();
          return bounds.top <= marker && bounds.bottom > marker;
        });
        navigationLinks.forEach(link => {
          const selected = Boolean(activeSection && link.hash === `#${activeSection.id}`);
          if (selected) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
        navigationFrame = 0;
      });
    };
    window.addEventListener('scroll', updateActiveNavigation, { passive: true });
    window.addEventListener('resize', updateActiveNavigation, { passive: true });
    updateActiveNavigation();
  }

  const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const heroPoster = document.querySelector('.poster-link');
  if (heroPoster && motionIsAllowed && hasFinePointer) {
    heroPoster.addEventListener('pointermove', event => {
      if (!motionIsAllowed) return;
      const bounds = heroPoster.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
      const y = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height));
      heroPoster.style.setProperty('--tilt-x', `${((.5 - y) * 4).toFixed(2)}deg`);
      heroPoster.style.setProperty('--tilt-y', `${((x - .5) * 5).toFixed(2)}deg`);
      heroPoster.style.setProperty('--glow-x', `${(x * 100).toFixed(1)}%`);
      heroPoster.style.setProperty('--glow-y', `${(y * 100).toFixed(1)}%`);
    });
    const resetPosterTilt = () => {
      heroPoster.style.removeProperty('--tilt-x');
      heroPoster.style.removeProperty('--tilt-y');
      heroPoster.style.removeProperty('--glow-x');
      heroPoster.style.removeProperty('--glow-y');
    };
    heroPoster.addEventListener('pointerleave', resetPosterTilt);
    heroPoster.addEventListener('pointercancel', resetPosterTilt);
  }

  if (motionIsAllowed && hasFinePointer) {
    document.querySelectorAll('.r-item').forEach(card => {
      card.addEventListener('pointermove', event => {
        if (!motionIsAllowed) return;
        const bounds = card.getBoundingClientRect();
        card.style.setProperty('--pointer-x', `${((event.clientX - bounds.left) / bounds.width * 100).toFixed(1)}%`);
        card.style.setProperty('--pointer-y', `${((event.clientY - bounds.top) / bounds.height * 100).toFixed(1)}%`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.removeProperty('--pointer-x');
        card.style.removeProperty('--pointer-y');
      });
    });
  }

  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -28px 0px' });
    revealItems.forEach(item => observer.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add('is-visible'));
  }

  const stage = document.querySelector('.stage-section');
  const focusButton = document.querySelector('#focus-presentation');
  const setFocusView = enabled => {
    if (!stage) return;
    stage.classList.toggle('is-focus-view', enabled);
    document.body.classList.toggle('focus-view-open', enabled);
    focusButton?.setAttribute('aria-pressed', String(enabled));
    if (focusButton) focusButton.innerHTML = enabled ? 'EXIT FOCUS VIEW <span aria-hidden="true">×</span>' : 'FOCUS VIEW <span aria-hidden="true">⤢</span>';
  };
  focusButton?.addEventListener('click', () => setFocusView(!stage?.classList.contains('is-focus-view')));
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && stage?.classList.contains('is-focus-view')) setFocusView(false);
  });
  document.querySelector('#print-poster')?.addEventListener('click', () => window.print());
  const beatNodes = [...document.querySelectorAll('.speech-beat')];
  const railNodes = [...document.querySelectorAll('.rail-step')];
  const rehearsalButton = document.querySelector('#rehearse-pitch');
  const rehearsalLabel = rehearsalButton?.querySelector('.rehearse-label');
  const playIcon = rehearsalButton?.querySelector('.play-icon');
  const clock = document.querySelector('#rehearsal-clock');
  const progressTrack = document.querySelector('.progress-track');
  const progressFill = document.querySelector('#progress-fill');
  const waveform = document.querySelector('#audio-waveform');
  const waveformCurrent = document.querySelector('#waveform-current');
  const waveformDuration = document.querySelector('#waveform-duration');
  const rehearsalStatus = document.querySelector('#rehearsal-status');
  const timingLabel = document.querySelector('#presentation-timing');
  const audio = document.querySelector('#presentation-audio');
  const playbackSpeedButtons = [...document.querySelectorAll('.playback-speed button[data-rate]')];
  const estimatedDuration = 47.29;
  const beatWeights = beatNodes.map(beat => {
    const copy = beat.cloneNode(true);
    copy.querySelector('.beat-label')?.remove();
    return Math.max(1, (copy.textContent.match(/[\w’'-]+/g) || []).length);
  });
  const totalWords = beatWeights.reduce((sum, weight) => sum + weight, 0) || 1;
  const formatTime = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  let playbackRate = 1;
  let activeBeat = -1;
  let animationFrame = 0;

  const durationSeconds = () => audio && Number.isFinite(audio.duration) && audio.duration > 0
    ? audio.duration
    : estimatedDuration;

  const updateSegmentTimes = duration => {
    let elapsed = 0;
    let words = 0;
    railNodes.forEach((step, index) => {
      words += beatWeights[index] || 1;
      const boundary = index === railNodes.length - 1 ? duration : Math.round(duration * words / totalWords);
      const time = step.querySelector('.rail-time');
      if (time) time.textContent = `${String(Math.max(1, boundary - elapsed)).padStart(2, '0')}s`;
      elapsed = boundary;
    });
  };

  const updateDurationLabels = () => {
    const duration = durationSeconds();
    const seconds = Math.round(duration);
    document.querySelectorAll('.audio-duration').forEach(node => { node.textContent = formatTime(seconds); });
    if (timingLabel) timingLabel.textContent = `YOUR ${seconds}-SECOND MOMENT`;
    if (waveformDuration) waveformDuration.textContent = formatTime(Math.floor(duration));
    progressTrack?.setAttribute('aria-valuemax', String(seconds));
    updateSegmentTimes(seconds);
  };

  const updateBeat = index => {
    const next = Math.max(0, Math.min(beatNodes.length - 1, index));
    if (next === activeBeat) return;
    activeBeat = next;
    beatNodes.forEach((beat, i) => {
      beat.classList.toggle('is-current', i === next);
      beat.classList.toggle('is-done', i < next);
    });
    railNodes.forEach((step, i) => {
      step.classList.toggle('is-active', i === next);
      step.classList.toggle('is-done', i < next);
    });
  };

  const updateReadout = () => {
    const duration = durationSeconds();
    const current = audio && Number.isFinite(audio.currentTime) ? Math.min(duration, audio.currentTime) : 0;
    const remaining = Math.max(0, Math.ceil((duration - current) / playbackRate));
    const progress = Math.min(100, Math.max(0, current / duration * 100));
    if (clock) clock.textContent = formatTime(remaining);
    if (progressFill) progressFill.style.width = `${progress}%`;
    waveform?.style.setProperty('--wave-progress', `${progress}%`);
    if (waveformCurrent) waveformCurrent.textContent = formatTime(Math.floor(current));
    progressTrack?.setAttribute('aria-valuenow', String(Math.floor(current)));
    progressTrack?.setAttribute('aria-valuetext', `${formatTime(remaining)} remaining`);

    let wordsPassed = current / duration * totalWords;
    let nextBeat = 0;
    for (let i = 0; i < beatWeights.length - 1; i += 1) {
      wordsPassed -= beatWeights[i];
      if (wordsPassed < 0) break;
      nextBeat = i + 1;
    }
    updateBeat(nextBeat);
  };

  const updatePlayButton = () => {
    const playing = Boolean(audio && !audio.paused && !audio.ended);
    rehearsalButton?.setAttribute('aria-pressed', String(playing));
    if (rehearsalLabel) {
      rehearsalLabel.textContent = playing
        ? 'Pause presentation'
        : audio?.ended ? 'Play presentation again'
          : audio?.currentTime > 0 ? 'Continue presentation' : 'Play presentation';
    }
    if (playIcon) playIcon.textContent = playing ? 'Ⅱ' : '▶';
    stage?.classList.toggle('is-rehearsing', playing);
    stage?.classList.toggle('is-speaking', playing);
  };

  const stopProgressAnimation = () => {
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  };

  const animateProgress = () => {
    updateReadout();
    if (audio && !audio.paused && !audio.ended) animationFrame = window.requestAnimationFrame(animateProgress);
    else animationFrame = 0;
  };

  playbackSpeedButtons.forEach(button => button.addEventListener('click', () => {
    playbackRate = Number(button.dataset.rate) || 1;
    if (audio) audio.playbackRate = playbackRate;
    playbackSpeedButtons.forEach(option => {
      const selected = option === button;
      option.classList.toggle('is-selected', selected);
      option.setAttribute('aria-pressed', String(selected));
    });
    updateReadout();
  }));

  audio?.addEventListener('loadedmetadata', () => {
    updateDurationLabels();
    updateReadout();
  });
  audio?.addEventListener('durationchange', updateDurationLabels);
  audio?.addEventListener('timeupdate', updateReadout);
  audio?.addEventListener('play', () => {
    updatePlayButton();
    if (rehearsalStatus) rehearsalStatus.textContent = 'English narration playing.';
    stopProgressAnimation();
    animateProgress();
  });
  audio?.addEventListener('pause', () => {
    stopProgressAnimation();
    updatePlayButton();
    updateReadout();
    if (rehearsalStatus && !audio.ended) rehearsalStatus.textContent = 'Narration paused. Continue when you’re ready.';
  });
  audio?.addEventListener('ended', () => {
    stopProgressAnimation();
    updatePlayButton();
    updateReadout();
    updateBeat(beatNodes.length - 1);
    if (rehearsalStatus) rehearsalStatus.textContent = 'That’s the finish. You’re ready for class.';
  });
  audio?.addEventListener('error', () => {
    stopProgressAnimation();
    updatePlayButton();
    if (rehearsalStatus) rehearsalStatus.textContent = 'The narration could not load. Check the audio file and try again.';
  });

  rehearsalButton?.addEventListener('click', () => {
    if (!audio) {
      if (rehearsalStatus) rehearsalStatus.textContent = 'The narration file is not available on this page.';
      return;
    }
    if (!audio.paused) {
      audio.pause();
      return;
    }
    if (audio.ended) audio.currentTime = 0;
    audio.playbackRate = playbackRate;
    if (rehearsalStatus) rehearsalStatus.textContent = 'Starting the English narration…';
    audio.play().catch(() => {
      updatePlayButton();
      if (rehearsalStatus) rehearsalStatus.textContent = 'The narration could not start. Tap play to try again.';
    });
  });

  updateDurationLabels();
  updateBeat(0);
  updateReadout();
  updatePlayButton();
})();
