import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import FireworksShow from './fireworks/FireworksShow.js';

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
  const celebrationTimer = useRef(0);
  const [soundOn, setSoundOn] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [stars] = useState(() => Array.from({ length: STAR_COUNT }, (_, i) => ({
    id: i,
    left: `${(i * 47.31 + (i % 5) * 9.7) % 100}%`,
    top: `${(i * 29.73 + (i % 7) * 6.4) % 100}%`,
    delay: `${(i % 11) * -0.63}s`,
    duration: `${2.6 + (i % 6) * 0.7}s`,
    size: i % 12 === 0 ? '2px' : '1px',
  })), []);

  const burst = useCallback((count = 1, grand = false) => {
    fireworksRef.current?.launchRandom({ count, grand });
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
    const update = () => {
      setReducedMotion(query.matches);
      fireworksRef.current?.setReducedMotion(query.matches);
    };
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!fireworksHost.current) return undefined;
    const lowPower = window.matchMedia('(max-width: 700px)').matches
      || (navigator.deviceMemory && navigator.deviceMemory <= 4)
      || Boolean(navigator.connection?.saveData);
    let fireworks = null;
    try {
      fireworks = new FireworksShow(fireworksHost.current, { reducedMotion, lowPower });
      fireworksRef.current = fireworks;
      fireworks.start();
    } catch (error) {
      fireworks?.stop();
      fireworksRef.current = null;
      console.warn('Fireworks could not start; the celebration background remains available.', error);
    }
    return () => {
      fireworks?.stop();
      fireworksRef.current = null;
    };
    // The renderer applies live motion preference changes through setReducedMotion.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => window.clearTimeout(celebrationTimer.current), []);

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
    fireworksRef.current?.finale();
    if (soundOn) {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          soundContext.current ??= new AudioContextClass();
          if (soundContext.current.state === 'suspended') soundContext.current.resume();
          makeChime(soundContext.current);
        }
      } catch { /* Audio is optional; the finale continues without it. */ }
    }
    window.clearTimeout(celebrationTimer.current);
    celebrationTimer.current = window.setTimeout(() => setCelebrating(false), reducedMotion ? 900 : 3600);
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
          {/* <div className="eyebrow"><span /> A NEW CHAPTER BEGINS <span /></div> */}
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
