import { Link } from 'react-router-dom';
import wordmark from '../assets/wordmark.webp';
import seal from '../assets/seal.webp';

/** Platform wordmark. The platform name lives here only, so renaming it is one edit. */
export const PLATFORM_NAME = 'غسق';

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label={`${PLATFORM_NAME}، الصفحة الرئيسية`}>
      <img src={wordmark} alt="" width={520} height={340} />
    </Link>
  );
}

/** The seal: the platform's stamp, used large where a page needs a brand moment (lobby footer, 404). */
export function Seal({ className = '' }: { className?: string }) {
  return <img src={seal} alt="" className={`seal ${className}`.trim()} width={480} height={436} />;
}
