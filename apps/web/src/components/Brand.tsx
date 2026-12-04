import { Link } from 'react-router-dom';

/** Platform wordmark. The platform name lives here only, so renaming it is one edit. */
export const PLATFORM_NAME = 'BLACK VAULT';

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label={`${PLATFORM_NAME}، الصفحة الرئيسية`}>
      <span className="brand-mark" aria-hidden="true" />
      <span className="brand-word">{PLATFORM_NAME}</span>
    </Link>
  );
}
