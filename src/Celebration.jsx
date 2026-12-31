import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Fireworks } from 'fireworks-js';
import { gsap } from 'gsap';

const LetterModal = lazy(() => import('./components/LetterModal.jsx'));

const STAR_COUNT = 72;

function makeChime(context) {
  const now = context.currentTime;
  [523.25, 659.25, 783.99].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, now + index * 0.07);
    gain.gain.exponentialRampToValueAtTime(0.055, now + index * 0.07 + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.07 + 0.8);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now + index * 0.07);
    oscillator.stop(now + index * 0.07 + 0.85);
  });
}

export default function Celebration() {
  const fireworksHost = useRef(null);
  const fireworksRef = useRef(null);
  const soundContext = useRef(null);
  const sequenceTimers = useRef([]);
  const [soundOn, setSoundOn] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [stars] = useState(() => Array.from({ length: STAR_COUNT }, (_, i) => ({
    id: i,
    left: `${(i * 47.31 + (i % 5) * 9.7) % 100}%`,
    top: `${(i * 29.73 + (i % 7) * 6.4) % 100}%`,
    delay: `${(i % 11) * -0.63}s`,
    duration: `${2.6 + (i % 6) * 0.7}s`,
    size: i % 12 === 0 ? '2px' : '1px',
  })), []);

  const burst = useCallback((count = 1, grand = false) => {
    const instance = fireworksRef.current;
    if (!instance) return;
    if (grand) {
      const previous = instance.currentOptions;
      instance.updateOptions({
        intensity: 55,
        rocketsPoint: { min: 15, max: 85 },
        explosion: 8,
        particles: 105,
        brightness: { min: 58, max: 88 },
      });
      instance.launch(count);
      const timer = window.setTimeout(() => {
        instance.updateOptions({
          intensity: 20,
          explosion: previous.explosion,
          particles: previous.particles,
          brightness: previous.brightness,
          rocketsPoint: previous.rocketsPoint,
        });
      }, 1900);
      sequenceTimers.current.push(timer);
    } else {
      const previous = instance.currentOptions;
      const palettes = [
        { hue: { min: 34, max: 58 }, explosion: 4, particles: 46 },
        { hue: { min: 188, max: 224 }, explosion: 6, particles: 66 },
        { hue: { min: 264, max: 302 }, explosion: 5, particles: 56 },
        { hue: { min: 326, max: 352 }, explosion: 5, particles: 54 },
      ];
      const palette = palettes[Math.floor(Math.random() * palettes.length)];
      instance.updateOptions(palette);
      instance.launch(count);
      const timer = window.setTimeout(() => {
        instance.updateOptions({ hue: previous.hue, explosion: previous.explosion, particles: previous.particles });
      }, 1650);
      sequenceTimers.current.push(timer);
    }
    if (soundOn) {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        soundContext.current ??= new AudioContextClass();
        if (soundContext.current.state === 'suspended') soundContext.current.resume();
        makeChime(soundContext.current);
      } catch { /* Audio is optional; animation continues without it. */ }
    }
  }, [soundOn]);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!fireworksHost.current) return undefined;
    const lowPower = window.matchMedia('(max-width: 700px)').matches
      || (navigator.deviceMemory && navigator.deviceMemory <= 4)
      || Boolean(navigator.connection?.saveData);
    const fireworks = new Fireworks(fireworksHost.current, {
      autoresize: true,
      opacity: 0.28,
      acceleration: 1.04,
      friction: 0.96,
      gravity: 1.45,
      particles: lowPower ? 34 : 68,
      traceLength: 4,
      traceSpeed: 10,
      explosion: lowPower ? 4 : 6,
      intensity: reducedMotion ? 6 : 20,
      flickering: 45,
      lineStyle: 'round',
      lineWidth: { explosion: { min: 1, max: 3 }, trace: { min: 1, max: 2 } },
      hue: { min: 0, max: 360 },
      delay: { min: 28, max: 58 },
      rocketsPoint: { min: 8, max: 92 },
      brightness: { min: 45, max: 80 },
      decay: { min: 0.012, max: 0.025 },
      boundaries: { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight, debug: false },
      sound: { enabled: false },
    });
    fireworksRef.current = fireworks;
    fireworks.start();
    const initial = window.setTimeout(() => fireworks.launch(lowPower ? 2 : 3), 650);
    const resizeCanvas = () => {
      const bounds = fireworksHost.current?.getBoundingClientRect();
      if (!bounds) return;
      const width = Math.max(1, Math.round(bounds.width));
      const height = Math.max(1, Math.round(bounds.height));
      fireworks.updateSize({ width, height });
      fireworks.updateBoundaries({ x: 0, y: 0, width, height });
    };
    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(fireworksHost.current);
    const cadence = reducedMotion ? null : window.setInterval(() => {
      if (document.visibilityState === 'visible' && Math.random() > 0.22) fireworks.launch(1 + Math.floor(Math.random() * 2));
    }, 1700);
    return () => {
      window.clearTimeout(initial);
      if (cadence !== null) window.clearInterval(cadence);
      resizeObserver.disconnect();
      sequenceTimers.current.forEach(window.clearTimeout);
      sequenceTimers.current = [];
      fireworks.stop(true);
      fireworksRef.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => () => {
    if (soundContext.current && soundContext.current.state !== 'closed') soundContext.current.close();
  }, []);

  useEffect(() => {
    const context = gsap.context(() => {
      if (reducedMotion) {
        gsap.set('.eyebrow, .title-line, .year, .message, .actions, .corner-note', { autoAlpha: 1, y: 0, rotateX: 0 });
        return;
      }
      const entrance = gsap.timeline({ defaults: { ease: 'power3.out' } });
      entrance.fromTo('.eyebrow', { autoAlpha: 0, y: 12, letterSpacing: '0.42em' }, { autoAlpha: 1, y: 0, letterSpacing: '0.28em', duration: 0.9, delay: 0.15 });
      entrance.fromTo('.title-line', { autoAlpha: 0, y: 30, rotateX: 18 }, { autoAlpha: 1, y: 0, rotateX: 0, duration: 1.15, stagger: 0.18 }, '-=0.45');
      entrance.fromTo('.year', { autoAlpha: 0, y: 26, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.05, ease: 'power2.out' }, '-=0.48');
      entrance.fromTo('.message, .actions', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.75, stagger: 0.16 }, '-=0.35');
      entrance.fromTo('.corner-note', { autoAlpha: 0 }, { autoAlpha: 0.72, duration: 1.1 }, '-=0.15');
      gsap.to('.year', { textShadow: '0 0 38px rgba(238, 203, 143, .28), 0 0 85px rgba(176, 155, 227, .16)', duration: 2.8, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      gsap.to('.content', { y: -5, duration: 4.8, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 1.8 });
      gsap.to('.halo', { scale: 1.08, opacity: 0.74, duration: 5.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    });
    return () => context.revert();
  }, [reducedMotion]);

  const celebrateAgain = () => {
    if (celebrating) return;
    setCelebrating(true);
    burst(5, true);
    const schedule = [350, 850, 1450, 2150, 2900];
    schedule.forEach((delay, index) => {
      const timer = window.setTimeout(() => burst(index === 4 ? 4 : 2 + (index % 2), index === 4), delay);
      sequenceTimers.current.push(timer);
    });
    const finish = window.setTimeout(() => setCelebrating(false), 3900);
    sequenceTimers.current.push(finish);
  };

  const handleCelebrationTap = (event) => {
    if (event.target.closest('button')) return;
    const instance = fireworksRef.current;
    if (!instance) return;
    // Keep the default autonomous launches while letting a tap add a small flourish.
    burst(2);
  };

  return (
    <>
      <main className="celebration" onPointerDown={handleCelebrationTap}>
        <div className="night-sky" aria-hidden="true" />
        <div className="starfield" aria-hidden="true">
          {stars.map((star) => <i key={star.id} style={{ left: star.left, top: star.top, animationDelay: star.delay, animationDuration: star.duration, width: star.size, height: star.size }} />)}
        </div>
        <div className="particle-drift" aria-hidden="true"><span /><span /><span /><span /><span /><span /><span /></div>
        <div className="fireworks-layer" ref={fireworksHost} aria-hidden="true" />
        <div className="vignette" aria-hidden="true" />

        <div className="corner-note corner-note--left">A LITTLE MAGIC<br />FOR YOUR NEW YEAR</div>
        <div className="corner-note corner-note--right"><span className="status-dot" /> MIDNIGHT · 2027</div>

        <section className="content" aria-label="New Year 2027 celebration">
          <div className="halo" aria-hidden="true" />
          <div className="eyebrow"><span /> A NEW CHAPTER BEGINS <span /></div>
          <h1 className="title">
            <span className="title-line">HAPPY NEW YEAR</span>
            <span className="title-line title-line--baby">BABY<span className="exclamation">!!</span></span>
          </h1>
          {/* <div className="year-wrap"><span className="year-rule" /><div className="year">2027</div><span className="year-rule" /></div> */}
          {/* <p className="message">May this year bring new beginnings,<br className="desktop-break" /> endless possibilities, and unforgettable memories.</p> */}
          <div className="actions">
            <button className={`celebrate-button${celebrating ? ' is-celebrating' : ''}`} onClick={celebrateAgain} disabled={celebrating}>
              <span className="button-spark" aria-hidden="true">✳</span>
              <span>{celebrating ? 'MAKE A WISH' : 'CELEBRATE AGAIN'}</span>
              <span className="button-arrow" aria-hidden="true">↗</span>
            </button>
            <button className="letter-button" onClick={() => setLetterOpen(true)} aria-haspopup="dialog" aria-label="View my letter">
              <svg aria-hidden="true" viewBox="0 0 20 16" fill="none">
                <path d="M1.25 2.25c0-.55.45-1 1-1h15.5c.55 0 1 .45 1 1v11.5c0 .55-.45 1-1 1H2.25c-.55 0-1-.45-1-1V2.25Z" stroke="currentColor" strokeWidth="1.1" />
                <path d="m2 2 8 6.5L18 2" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
                <path d="M10 13.25c-2.1-1.4-3-2.25-3-3.2 0-1.35 1.8-1.75 3-.45 1.2-1.3 3-.9 3 .45 0 .95-.9 1.8-3 3.2Z" fill="currentColor" />
              </svg>
              <span>VIEW MY LETTER</span>
            </button>
            <button className={`sound-button${soundOn ? ' sound-button--on' : ''}`} onClick={() => setSoundOn((value) => !value)} aria-pressed={soundOn} aria-label={soundOn ? 'Turn celebration sound off' : 'Turn celebration sound on'}>
              <span className="sound-icon" aria-hidden="true">{soundOn ? '♫' : '♪'}</span>
              <span>SOUND {soundOn ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </section>

        <footer className="footer"><span>MADE OF WISHES &amp; WONDER</span><span className="footer-star">✦</span><span>HERE’S TO EVERYTHING AHEAD</span></footer>
      </main>
      {letterOpen && <Suspense fallback={<div className="letter-loading" role="status">Opening your letter…</div>}><LetterModal onRequestClose={() => setLetterOpen(false)} /></Suspense>}
    </>
  );
}
