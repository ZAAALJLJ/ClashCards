import { FaBolt } from 'react-icons/fa';

function Logo() {
  return (
    <div className="cc-logo">
      <span className="cc-hex cc-logo__mark" aria-hidden="true">
        <FaBolt />
      </span>
      <span className="cc-logo__word">ClashCards</span>
    </div>
  );
}

export default Logo;
