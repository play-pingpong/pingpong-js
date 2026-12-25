/** What only the web app needs: starting without a connection, and the offer to install it */
navigator.serviceWorker?.register('./service-worker.js').catch((error) => console.error('The app will not start offline:', error));

const DISMISSED = 'pwa-install-dismissed';
const offer = document.getElementById('pwa-install-prompt')!;
let install: (Event & { prompt: () => Promise<unknown> }) | undefined;

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  install = event as typeof install;
  if (!localStorage.getItem(DISMISSED)) offer.style.display = 'block';
});
window.addEventListener('appinstalled', () => { offer.style.display = 'none'; });

document.getElementById('pwa-install-btn')!.addEventListener('click', () => {
  offer.style.display = 'none';
  // The browser only lets each event ask once
  void install?.prompt();
  install = undefined;
});
document.getElementById('pwa-dismiss-btn')!.addEventListener('click', () => {
  offer.style.display = 'none';
  localStorage.setItem(DISMISSED, 'true');
});
