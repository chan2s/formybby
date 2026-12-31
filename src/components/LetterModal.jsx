import React, { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import letterPaperTemplate from '../assets/letter-paper.svg?raw';
import './LetterModal.css';

const PaperCrumple = lazy(() => import('./PaperCrumple.jsx'));

class PaperErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Edit this object to personalize the letter. The current copy is intentionally a placeholder.
export const LETTER_CONTENT = {
  greeting: 'My Bby,',
  paragraphs: [
    'Happy New Year Trisha Kate M. Tia!',
    'Ayawg palabig inom ron baby HAHAHHAHA',
  ],
  closing: 'With love,',
  signature: 'YOU',
  date: 'January 1, 2027',
};

const escapeXml = (value) => String(value).replace(/[<>&"']/g, (character) => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;',
}[character]));

function wrapLetterText(value, maxCharacters = 44) {
  const words = String(value).trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (line && `${line} ${word}`.length > maxCharacters) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function makeLetterTexture(content) {
  const bodyLines = content.paragraphs.flatMap((paragraph, index) => [
    ...(index ? [''] : []),
    ...wrapLetterText(paragraph),
  ]);
  const bodyStartY = 322;
  const lineHeight = 39;
  const body = bodyLines.map((line, index) => line
    ? `<text x="92" y="${bodyStartY + index * lineHeight}" class="body">${escapeXml(line)}</text>`
    : '').join('\n');
  const closingY = Math.min(934, Math.max(790, bodyStartY + bodyLines.length * lineHeight + 62));
  const printedLetter = `
    <g fill="#4d4031" font-family="Georgia, 'Times New Roman', serif">
      <text x="716" y="184" text-anchor="end" class="date">${escapeXml(content.date)}</text>
      <text x="92" y="250" class="greeting">${escapeXml(content.greeting)}</text>
      ${body}
      <text x="92" y="${closingY}" class="closing">${escapeXml(content.closing)}</text>
      <text x="92" y="${closingY + 52}" class="signature">${escapeXml(content.signature)}</text>
    </g>
    <style>
      .date { fill:#8a7049; font-size:18px; font-style:italic; letter-spacing:1px; }
      .greeting { fill:#594733; font-size:30px; font-style:italic; }
      .body { font-size:24px; }
      .closing { font-size:25px; font-style:italic; }
      .signature { fill:#765d3b; font-size:31px; font-style:italic; }
    </style>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(letterPaperTemplate.replace('</svg>', `${printedLetter}</svg>`))}`;
}

export default function LetterModal({ onRequestClose }) {
  const overlayRef = useRef(null);
  const cardRef = useRef(null);
  const closeRef = useRef(null);
  const closingRef = useRef(false);
  const [paperEnabled, setPaperEnabled] = useState(false);
  const [paperReady, setPaperReady] = useState(false);
  const letterTexture = useMemo(() => makeLetterTexture(LETTER_CONTENT), []);
  const handlePaperReady = useCallback(() => setPaperReady(true), []);
  const handlePaperError = useCallback(() => setPaperReady(false), []);

  useEffect(() => {
    // Let the complete letter texture paint before loading the WebGL solver.
    const timer = window.setTimeout(() => setPaperEnabled(true), 180);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== 'Tab' || !overlayRef.current) return;
      const focusable = [...overlayRef.current.querySelectorAll('button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])')];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const entrance = gsap.context(() => {
      if (prefersReducedMotion) {
        gsap.set([overlayRef.current, cardRef.current], { autoAlpha: 1, clearProps: 'transform' });
        return;
      }
      gsap.set(overlayRef.current, { autoAlpha: 0 });
      gsap.set(cardRef.current, { autoAlpha: 0, y: 22, rotateX: -5, scale: 0.975, transformPerspective: 1100 });
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .to(overlayRef.current, { autoAlpha: 1, duration: 0.32 })
        .to(cardRef.current, { autoAlpha: 1, y: 0, rotateX: 0, scale: 1, duration: 0.68 }, '-=0.1');
    }, overlayRef);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      entrance.revert();
      if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
    };
    // The modal owns the single Escape and focus trap listener for its lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onRequestClose();
      return;
    }
    gsap.timeline({ onComplete: onRequestClose, defaults: { ease: 'power2.in' } })
      .to(cardRef.current, { autoAlpha: 0, y: 12, rotateX: 2, scale: 0.985, duration: 0.24 })
      .to(overlayRef.current, { autoAlpha: 0, duration: 0.2 }, '-=0.1');
  };

  return (
    <div
      ref={overlayRef}
      className="letter-overlay"
      onPointerDown={(event) => { if (event.target === event.currentTarget) close(); }}
      aria-hidden="false"
    >
      <section ref={cardRef} className="letter-dialog" role="dialog" aria-modal="true" aria-labelledby="letter-title" aria-describedby="letter-instructions letter-copy">
        <button ref={closeRef} className="letter-close" type="button" onClick={close} aria-label="Close the letter">
          <span aria-hidden="true">×</span>
        </button>
        <div className="letter-heading">
          <span className="letter-kicker">A LITTLE SOMETHING FOR YOU</span>
          <h2 id="letter-title">A letter for the new year</h2>
          <span className="letter-date">{LETTER_CONTENT.date}</span>
          <span className="letter-divider" aria-hidden="true"><i /> <span>♥</span> <i /></span>
        </div>
        <div className={`letter-paper-wrap${paperReady ? ' is-paper-ready' : ''}`}>
          <img className="letter-artwork" src={letterTexture} alt="" aria-hidden="true" />
          {paperEnabled && (
            <PaperErrorBoundary>
              <Suspense fallback={null}>
                <PaperCrumple
                  src={letterTexture}
                  alt="Cream stationery with a fine gold border and small heart ornaments"
                  width={404}
                  height={570}
                  detail={window.matchMedia('(max-width: 700px)').matches ? 32 : 48}
                  style={{ height: 'auto' }}
                  releaseBehavior="restore"
                  crumpleAmount={0.85}
                  crumpleDuration={0.55}
                  releaseDuration={0.4}
                  foldCount={6}
                  foldSharpness={0.6}
                  wrinkleDepth={0.65}
                  draggable={true}
                  returnToOrigin={true}
                  onReady={handlePaperReady}
                  onError={handlePaperError}
                />
              </Suspense>
            </PaperErrorBoundary>
          )}
          <article id="letter-copy" className="letter-copy sr-only" aria-label="Personal letter">
            <p className="letter-greeting">{LETTER_CONTENT.greeting}</p>
            {LETTER_CONTENT.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            <p className="letter-closing">{LETTER_CONTENT.closing}</p>
            <p className="letter-signature">{LETTER_CONTENT.signature}</p>
          </article>
        </div>
        <p className="letter-instructions" id="letter-instructions">Hold and drag the paper, then let go to smooth it flat.</p>
        <span className="letter-bottom-heart" aria-hidden="true">♡</span>
      </section>
    </div>
  );
}
