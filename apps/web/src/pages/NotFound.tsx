import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <main className="container center-page not-found">
      <p className="title-lat" aria-hidden="true">404</p>
      <h1>الصفحة دي مش موجودة.</h1>
      <Link to="/" className="btn btn-primary">
        ارجع للقضايا
      </Link>
    </main>
  );
}
