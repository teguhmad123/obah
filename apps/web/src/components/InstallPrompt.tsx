import { useEffect, useState } from 'react';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!deferred || dismissed) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl bg-indigo-600 shadow-lg text-sm">
      <span>Install Obah as an app</span>
      <button
        type="button"
        onClick={async () => {
          await deferred.prompt();
          setDismissed(true);
        }}
        className="px-3 py-1 rounded-lg bg-white text-indigo-700 font-medium"
      >
        Install
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="text-indigo-200 hover:text-white"
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
}
