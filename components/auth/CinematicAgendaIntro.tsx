"use client";

import { useEffect } from "react";

type CinematicMode = "open" | "close";

const OPEN_DURATION_MS = 1800;
const CLOSE_DURATION_MS = 1800;

export default function CinematicAgendaIntro({
  mode = "open",
  onComplete,
  fadeOut = false,
}: {
  mode?: CinematicMode;
  onComplete?: () => void;
  fadeOut?: boolean;
}) {
  useEffect(() => {
    if (!onComplete) return;

    const prefersReducedMotion =
      typeof window !== "undefined" && "matchMedia" in window
        ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
        : false;
    const duration = prefersReducedMotion ? 260 : mode === "open" ? OPEN_DURATION_MS : CLOSE_DURATION_MS;

    const timeout = window.setTimeout(onComplete, duration);
    return () => window.clearTimeout(timeout);
  }, [mode, onComplete]);

  return (
    <div className={`cinematic-root mode-${mode} ${fadeOut ? "fade-out" : ""}`}>
      <div className="cinematic-bg" />
      <div className="cinematic-vignette" />
      <div className="cinematic-rim" />

      <div className="scene-wrap">
        <div className="book-floor" />

        <div className="agenda-book" aria-hidden="true">
          <div className="book-pages">
            <span className="paper paper-one" />
            <span className="paper paper-two" />
            <span className="paper paper-three" />
          </div>

          <div className="book-cover">
            <div className="cover-spine" />
            <div className="cover-shine" />
            <div className="cover-content">
              <p className="cover-kicker">Agendaku</p>
              <h1 className="cover-title">AGENDA</h1>
              <p className="cover-subtitle">:Dengan Agenda Kegiatan Terdata</p>
            </div>
          </div>
        </div>

        <p className="scene-caption">
          {mode === "open" ? "Membuka agenda..." : "Menutup agenda..."}
        </p>
      </div>

      <style jsx>{`
        .cinematic-root {
          position: fixed;
          inset: 0;
          z-index: 160;
          overflow: hidden;
          isolation: isolate;
          background: #040f07;
          color: #f3fff8;
          transition: opacity 0.45s ease, transform 0.45s ease, filter 0.45s ease;
        }

        .cinematic-root.fade-out {
          opacity: 0;
          transform: scale(1.01);
          filter: blur(2px) saturate(1.06);
          pointer-events: none;
        }

        .cinematic-bg {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(circle at 26% 18%, rgba(133, 238, 176, 0.34), transparent 46%),
            radial-gradient(circle at 78% 20%, rgba(255, 255, 255, 0.12), transparent 33%),
            radial-gradient(circle at 52% 72%, rgba(13, 44, 28, 0.9), transparent 58%),
            linear-gradient(155deg, #031007 0%, #0e2518 56%, #1f4f36 100%);
          animation: bgPulse 5.6s ease-in-out infinite;
        }

        .cinematic-vignette {
          position: absolute;
          inset: -14%;
          background: radial-gradient(circle, rgba(0, 0, 0, 0) 40%, rgba(0, 0, 0, 0.52) 100%);
        }

        .cinematic-rim {
          position: absolute;
          inset: -30% -10%;
          background: radial-gradient(circle, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0) 58%);
          filter: blur(28px);
          animation: rimMove 7.2s ease-in-out infinite;
        }

        .scene-wrap {
          position: relative;
          z-index: 2;
          width: 100vw;
          height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          perspective: 2400px;
          transform-style: preserve-3d;
        }

        .book-floor {
          position: absolute;
          width: min(96vw, 1800px);
          height: min(18vh, 180px);
          border-radius: 999px;
          background: radial-gradient(circle, rgba(0, 0, 0, 0.52) 0%, rgba(0, 0, 0, 0.08) 62%, rgba(0, 0, 0, 0) 100%);
          transform: translateY(min(38vh, 390px));
          filter: blur(8px);
          animation: floorPulse 4.4s ease-in-out infinite;
        }

        .agenda-book {
          position: relative;
          width: min(96vw, 1780px);
          height: min(90vh, 980px);
          border-radius: clamp(0.9rem, 2.4vw, 2.2rem);
          transform-style: preserve-3d;
        }

        .mode-open .agenda-book {
          animation: cameraOpen 2.5s cubic-bezier(0.17, 0.8, 0.22, 1) both;
        }

        .mode-close .agenda-book {
          animation: cameraClose 2.2s cubic-bezier(0.22, 0.7, 0.28, 1) both;
        }

        .book-pages {
          position: absolute;
          inset: 0;
          border-radius: inherit;
          overflow: hidden;
          background: linear-gradient(135deg, #f9fffb 0%, #e3ece5 100%);
          box-shadow:
            0 36px 64px -34px rgba(0, 0, 0, 0.72),
            inset 0 0 0 1px rgba(255, 255, 255, 0.75);
          transform-origin: left center;
          transform: rotateY(-2deg);
        }

        .paper {
          position: absolute;
          border-radius: clamp(0.6rem, 1.4vw, 1.4rem);
          transform-origin: left center;
          background: linear-gradient(180deg, #ffffff 0%, #eff5f1 100%);
          box-shadow: inset 0 0 0 1px rgba(183, 196, 186, 0.46);
        }

        .paper-one {
          inset: 4.8% 2.8% 4.8% 4.8%;
        }

        .paper-two {
          inset: 6.4% 3.2% 6.4% 5.8%;
        }

        .paper-three {
          inset: 8.1% 3.7% 8.1% 6.8%;
        }

        .mode-open .paper-one {
          animation: pageSpreadA 1.45s 1.04s ease-in-out forwards;
        }

        .mode-open .paper-two {
          animation: pageSpreadB 1.4s 1.08s ease-in-out forwards;
        }

        .mode-open .paper-three {
          animation: pageSpreadC 1.35s 1.12s ease-in-out forwards;
        }

        .mode-close .paper-one {
          transform: rotateY(-17deg);
          animation: pageGatherA 1.8s 0.15s ease-in-out forwards;
        }

        .mode-close .paper-two {
          transform: rotateY(-11deg);
          animation: pageGatherB 1.65s 0.18s ease-in-out forwards;
        }

        .mode-close .paper-three {
          transform: rotateY(-6deg);
          animation: pageGatherC 1.5s 0.22s ease-in-out forwards;
        }

        .book-cover {
          position: absolute;
          inset: 0;
          border-radius: inherit;
          overflow: hidden;
          transform-origin: left center;
          border: 1px solid rgba(129, 226, 175, 0.36);
          background: linear-gradient(162deg, #0d2b1b 0%, #1c5639 58%, #2e9668 100%);
          box-shadow:
            0 42px 76px -35px rgba(0, 0, 0, 0.85),
            inset 0 0 0 1px rgba(255, 255, 255, 0.08),
            inset 24px 0 32px rgba(0, 0, 0, 0.22);
          backface-visibility: hidden;
        }

        .mode-open .book-cover {
          animation: coverOpen 1.59s 0.81s cubic-bezier(0.17, 0.8, 0.2, 1) forwards;
        }

        .mode-close .book-cover {
          transform: rotateY(-170deg);
          animation: coverClose 1.85s 0.2s cubic-bezier(0.28, 0.74, 0.34, 1) forwards;
        }

        .cover-spine {
          position: absolute;
          left: 0;
          top: 0;
          width: 11%;
          height: 100%;
          background: linear-gradient(180deg, rgba(6, 16, 10, 0.95) 0%, rgba(21, 57, 39, 0.88) 100%);
          box-shadow: 1px 0 0 rgba(255, 255, 255, 0.12);
        }

        .cover-shine {
          position: absolute;
          inset: -20% 22% auto auto;
          width: 42%;
          height: 78%;
          border-radius: 999px;
          background: radial-gradient(circle, rgba(255, 255, 255, 0.35) 0%, rgba(255, 255, 255, 0) 72%);
          transform: rotate(-18deg);
          filter: blur(12px);
          opacity: 0.7;
        }

        .cover-content {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          text-align: center;
          gap: clamp(0.4rem, 1.2vw, 0.95rem);
          padding: clamp(1rem, 2.6vw, 2.4rem) clamp(1rem, 2.8vw, 3rem) clamp(1rem, 2.2vw, 2rem) clamp(1.5rem, 3.6vw, 4rem);
          animation: textAppear 1.05s 0.2s ease-out both;
        }

        .mode-open .cover-content {
          animation: titlePopIn 1.25s 0.12s ease-out both;
        }

        .mode-close .cover-content {
          animation: closeTitleReveal 2.2s linear forwards;
        }

        .cover-kicker {
          font-size: clamp(0.68rem, 1.35vw, 1rem);
          letter-spacing: 0.28em;
          text-transform: uppercase;
          color: rgba(193, 233, 209, 0.94);
        }

        .cover-title {
          font-family: var(--font-display);
          font-size: clamp(3.2rem, 10vw, 9rem);
          line-height: 0.95;
          letter-spacing: 0.14em;
          color: #ffffff;
          text-transform: uppercase;
          text-shadow:
            0 2px 0 rgba(7, 24, 15, 0.5),
            0 18px 36px rgba(0, 0, 0, 0.52),
            0 0 34px rgba(199, 255, 225, 0.34);
          -webkit-text-stroke: 1px rgba(8, 28, 18, 0.42);
        }

        .cover-subtitle {
          max-width: 34ch;
          font-size: clamp(0.84rem, 2vw, 1.5rem);
          line-height: 1.4;
          color: rgba(220, 247, 233, 0.98);
          letter-spacing: 0.018em;
        }

        .scene-caption {
          position: absolute;
          bottom: clamp(20px, 5.5vh, 56px);
          font-size: clamp(0.75rem, 1.6vw, 1rem);
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: rgba(228, 245, 234, 0.92);
          animation: captionShow 1s 1.1s ease-out both;
        }

        .mode-close .scene-caption {
          animation: textFade 0.8s ease-out forwards;
        }

        @keyframes coverOpen {
          0% { transform: rotateY(0deg); }
          72% { transform: rotateY(-176deg); }
          100% { transform: rotateY(-170deg); }
        }

        @keyframes coverClose {
          0% { transform: rotateY(-170deg); }
          100% { transform: rotateY(0deg); }
        }

        @keyframes pageSpreadA {
          from { transform: rotateY(0deg); }
          to { transform: rotateY(-17deg); }
        }

        @keyframes pageSpreadB {
          from { transform: rotateY(0deg); }
          to { transform: rotateY(-11deg); }
        }

        @keyframes pageSpreadC {
          from { transform: rotateY(0deg); }
          to { transform: rotateY(-6deg); }
        }

        @keyframes pageGatherA {
          from { transform: rotateY(-17deg); }
          to { transform: rotateY(0deg); }
        }

        @keyframes pageGatherB {
          from { transform: rotateY(-11deg); }
          to { transform: rotateY(0deg); }
        }

        @keyframes pageGatherC {
          from { transform: rotateY(-6deg); }
          to { transform: rotateY(0deg); }
        }

        @keyframes cameraOpen {
          from {
            opacity: 0;
            transform: translateY(26px) scale(0.93);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes cameraClose {
          from {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
          to {
            opacity: 0;
            transform: translateY(10px) scale(0.97);
          }
        }

        @keyframes floorPulse {
          0%, 100% {
            opacity: 0.5;
            transform: translateY(min(38vh, 390px)) scale(1);
          }
          50% {
            opacity: 0.34;
            transform: translateY(min(37.5vh, 384px)) scale(0.96);
          }
        }

        @keyframes bgPulse {
          0%, 100% { filter: saturate(1); }
          50% { filter: saturate(1.14); }
        }

        @keyframes rimMove {
          0%, 100% { transform: translateX(-4%) translateY(-1%); opacity: 0.46; }
          50% { transform: translateX(4%) translateY(1.2%); opacity: 0.72; }
        }

        @keyframes textAppear {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes titlePopIn {
          from {
            opacity: 0;
            transform: translateY(14px) scale(0.96);
            filter: blur(3px);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
          }
        }

        @keyframes closeTitleReveal {
          0%, 62% {
            opacity: 0;
            transform: translateY(10px) scale(0.96);
            filter: blur(3px);
          }
          82% {
            opacity: 0.92;
            transform: translateY(2px) scale(0.995);
            filter: blur(0);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
          }
        }

        @keyframes captionShow {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes textFade {
          from { opacity: 1; }
          to { opacity: 0; }
        }

        @media (max-width: 640px) {
          .agenda-book {
            width: 100vw;
            height: 88vh;
          }

          .cover-title {
            letter-spacing: 0.1em;
          }

          .scene-caption {
            letter-spacing: 0.12em;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .cinematic-bg,
          .cinematic-rim,
          .book-floor,
          .agenda-book,
          .book-cover,
          .paper-one,
          .paper-two,
          .paper-three,
          .cover-content,
          .scene-caption {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
