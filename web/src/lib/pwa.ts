/** Instalable como app y disponible sin cobertura (el trabajo sin conexión está en public/sw.js). */
const $ = (id: string) => document.getElementById(id)!;
type InstallPrompt = Event & { prompt(): Promise<void> };
let pending: InstallPrompt | null = null;

// El navegador puede avisar antes de que el pueblo termine de cargar.
addEventListener('beforeinstallprompt', (ev) => {
  ev.preventDefault();
  pending = ev as InstallPrompt;
  $('installbtn').hidden = false;
});
addEventListener('appinstalled', () => ($('installbtn').hidden = true));

export function setupPWA() {
  // Safari no avisa: en iPhone y iPad se explica cómo hacerlo a mano.
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches;
  if (ios) $('installbtn').hidden = false;
  $('installbtn').onclick = () => {
    if (pending) {
      void pending.prompt();
      pending = null;
      $('installbtn').hidden = true;
    } else $('installhelp').hidden = false;
  };

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker
    .register('/sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then((reg) => {
      // Lo que ya se ha descargado en esta visita también se guarda.
      const used = performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(location.origin));
      reg.active?.postMessage([...new Set(['/', '/manifest.json', '/icon-192.png', ...used])]);
    })
    .catch((err) => console.warn('Sin modo sin conexión:', err.message));
}
