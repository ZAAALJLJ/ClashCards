import { useEffect, useRef, useState } from 'react';
import { FaCrown } from 'react-icons/fa';
import Logo from './Logo';

/* Left side of the Login / Sign up pages: logo, tagline and the
   "Study - Battle - Win" blocks joined by cables. */
const STAGE_W = 520;
const STAGE_H = 560;

function AuthShowcase({ tagline }) {
  const areaRef = useRef(null);
  const [scale, setScale] = useState(1);

  // Shrink the blocks so they always fit the space that is left, never scroll.
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return undefined;
    const update = () => {
      const { width, height } = el.getBoundingClientRect();
      setScale(Math.max(0.2, Math.min(1.6, width / STAGE_W, height / STAGE_H)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="auth-showcase">
      <Logo />
      <p className="auth-tagline">{tagline}</p>

      <div className="auth-stage-area" ref={areaRef}>
        <div
          className="auth-stage-box"
          style={{ width: STAGE_W * scale, height: STAGE_H * scale }}
        >
          <div
            className="auth-stage"
            style={{ transform: `scale(${scale})` }}
            aria-hidden="true"
          >
        <svg className="auth-cables" viewBox="0 0 520 560">
          <path d="M110 172 C10 240 210 300 120 372" />
          <path d="M296 64 C380 50 410 120 396 196" />
          <ellipse cx="110" cy="172" rx="9" ry="6" />
          <ellipse cx="120" cy="372" rx="9" ry="6" />
          <ellipse cx="296" cy="64" rx="9" ry="6" />
          <ellipse cx="396" cy="196" rx="9" ry="6" />
        </svg>

        <div className="auth-block auth-block--study">Study</div>
        <div className="auth-block auth-block--battle">Battle</div>
        <div className="auth-block auth-block--win">Win.</div>

        <span className="auth-cross">
          <svg className="auth-cross__shape" viewBox="0 0 110 110">
            <path d="M40 14h30v26h26v30H70v26H40V70H14V40h26z" />
          </svg>
          <FaCrown className="auth-cross__icon" />
        </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AuthShowcase;