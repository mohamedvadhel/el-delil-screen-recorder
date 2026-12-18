import { mount } from 'svelte';
import 'katex/dist/katex.min.css';
import App from './ui/App.svelte';
import { isPresenter } from './presenter/channel';
import { DESKTOP } from './platform';
import './ui/theme.css';
import './ui/ui.css';
import './ui/board.css';

const target = document.getElementById('app');
if (!target) throw new Error('Élément #app introuvable');
target.replaceChildren(); // retire l'écran d'attente de index.html

// « ?presentateur » : fenêtre présentateur (second écran), chargée à la demande
if (!DESKTOP && new URLSearchParams(location.search).has('compagnon'))
  void import('./companion/Tablet.svelte').then((m) => mount(m.default, { target }));
else if (isPresenter(location.search))
  void import('./presenter/Presenter.svelte').then((m) => mount(m.default, { target }));
else mount(App, { target });

// hors ligne : le service worker met l'application en cache (build de production seulement)
// (application de bureau : les fichiers sont déjà sur le disque)
if (import.meta.env.PROD && !DESKTOP && 'serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* navigation privée ou contexte non sécurisé : l'application marche, sans mode hors ligne */
    });
  });
}
