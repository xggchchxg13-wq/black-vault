import { Link } from 'react-router-dom';
import wordmark from '../assets/logo.webp';

/** Platform wordmark. The platform name lives here only, so renaming it is one edit. */
export const PLATFORM_NAME = 'UNSEALED';

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label={`${PLATFORM_NAME}، الصفحة الرئيسية`}>
      <img src={wordmark} alt="" width={885} height={262} />
    </Link>
  );
}
