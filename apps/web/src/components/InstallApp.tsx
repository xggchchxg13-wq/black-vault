import { useEffect, useState } from 'react';

/** Chrome and Edge hand out the install prompt once, early; keep it until the button is pressed. */
interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>;
}

let saved: InstallPrompt | null = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  saved = e as InstallPrompt;
});

const installed = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

const isApple = /iphone|ipad|ipod/i.test(navigator.userAgent);

export function InstallApp() {
  const [done, setDone] = useState(installed);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const onInstalled = () => setDone(true);
    window.addEventListener('appinstalled', onInstalled);
    return () => window.removeEventListener('appinstalled', onInstalled);
  }, []);

  if (done) return null;

  async function install() {
    if (!saved) return setHelp((v) => !v);
    const prompt = saved;
    saved = null;
    await prompt.prompt();
  }

  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm" onClick={install}>
        نزّلها كـ app
      </button>
      {help && (
        <p className="install-help" role="status">
          {isApple
            ? 'على iPhone أو iPad: افتح اللينك في Safari، دوس زرار Share، واختار Add to Home Screen.'
            : 'افتح قايمة المتصفح واختار Install app أو Add to Home screen. لو منزّلة قبل كده هتلاقيها بين البرامج.'}
        </p>
      )}
    </>
  );
}
