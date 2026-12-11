import { Link } from 'react-router-dom';
import { Seal } from '../components/Brand.tsx';

export function NotFound() {
  return (
    <main className="container center-page not-found">
      <Seal className="seal-lg" />
      <h1>الملف ده مش موجود.</h1>
      <Link to="/" className="btn btn-primary">
        ارجع للقضايا
      </Link>
    </main>
  );
}
