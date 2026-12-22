import { FaCrown } from 'react-icons/fa';
import Logo from './Logo';

/* Left side of the Login / Sign up pages: logo, tagline and the
   "Study - Battle - Win" blocks joined by cables. */
function AuthShowcase({ tagline }) {
  return (
    <section className="auth-showcase">
      <Logo />
      <p className="auth-tagline">{tagline}</p>

      <div className="auth-stage" aria-hidden="true">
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
    </section>
  );
}

export default AuthShowcase;