import { Link } from 'react-router';

export default function Brand() {
  return (
    <Link className="brand" to="/" aria-label="uTube home">
      <span className="brand-u" aria-hidden="true">u</span>
      <span className="brand-box" aria-hidden="true">Tube</span>
    </Link>
  );
}
