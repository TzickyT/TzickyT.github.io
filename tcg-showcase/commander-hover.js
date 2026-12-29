(() => {
  // Match the commander name in the deck image's alt text.
  const files = {
    anafenza: 'anafenza', darien: 'darrien', eivor: 'eivor',
    emmara: 'emmara', hazezon: 'hazezon', hermes: 'hermes',
    kassandra: 'kassandra', 'lady sun': 'lady-sun',
    liliana: 'liliana', marchesa: 'marchesa', thalia: 'thalia', zimone: 'zimone'
  };
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prepared = new WeakSet();
  function prepare(link) {
    if (prepared.has(link)) return;
    const img = link.querySelector('img');
    if (!img) return;
    const name = img.alt.trim().toLowerCase();
    const match = Object.keys(files).find(key => name === key || name.startsWith(key + ','));
    if (!match) return;
    prepared.add(link);
    // Use the extracted first frame as the lightweight thumbnail.
    // Keep the existing artwork if a thumbnail is missing.
    const original = img.src;
    img.addEventListener('error', () => { if (img.src !== original) img.src = original; });
    img.src = 'commander-video/' + files[match] + '.jpg';
    const frame = document.createElement('span');
    frame.className = 'commander-hover-frame';
    img.before(frame);
    frame.append(img);
    const video = document.createElement('video');
    video.className = 'commander-hover-video';
    video.muted = true;
    video.playsInline = true;
    video.preload = 'none';
    video.setAttribute('aria-hidden', 'true');
    frame.append(video);
    let active = false;
    function start() {
      if (active || motion.matches) return;
      active = true;
      if (!video.src) video.src = 'commander-video/' + files[match] + '.mp4';
      video.currentTime = 0;
      const playing = video.play();
      if (playing) playing.catch(() => { frame.classList.remove('is-playing'); });
    }
    function reset() {
      active = false;
      video.pause();
      frame.classList.remove('is-playing');
    }
    video.addEventListener('playing', () => {
      if (active && !motion.matches) frame.classList.add('is-playing');
      else video.pause();
    });
    video.addEventListener('error', () => frame.classList.remove('is-playing'));
    link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') start(); });
    link.addEventListener('pointerleave', reset);
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) start(); });
    link.addEventListener('blur', reset);
    motion.addEventListener('change', () => { if (motion.matches) reset(); });
  }
  function scan() { document.querySelectorAll('#row .deck').forEach(prepare); }
  const app = document.getElementById('app');
  if (!app) return;
  new MutationObserver(scan).observe(app, { childList: true, subtree: true });
  scan();
})();
