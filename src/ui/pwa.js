// Registro do service worker e aviso de nova versão. Ver contracts/production.md (PWA).
import { showToast } from './toast.js';

// Pula o registro em dev local (localhost não tem cache), iframes e contextos inseguros.
function canRegister() {
  if (!('serviceWorker' in navigator)) return false;
  if (!window.isSecureContext) return false;
  if (window.self !== window.top) return false;
  if (location.hostname === 'localhost') return false;
  return true;
}

function offerUpdate(worker) {
  showToast('Nova versão disponível', {
    action: {
      label: 'Atualizar',
      onClick: () => worker.postMessage('SKIP_WAITING'),
    },
    duration: 0,
  });
}

async function start() {
  if (!canRegister()) return;
  const sw = navigator.serviceWorker;
  const hadController = !!sw.controller;
  let reloaded = false;

  let reg;
  try {
    reg = await sw.register('./sw.js', { scope: './' });
  } catch {
    return; // sem offline: o site funciona normalmente
  }

  if (reg.waiting && sw.controller) offerUpdate(reg.waiting);

  reg.addEventListener('updatefound', () => {
    const installing = reg.installing;
    if (!installing) return;
    installing.addEventListener('statechange', () => {
      if (installing.state === 'installed' && sw.controller) {
        offerUpdate(reg.waiting || installing);
      }
    });
  });

  sw.addEventListener('controllerchange', () => {
    // Só recarrega quando uma versão nova assume uma página que já era controlada.
    if (hadController && !reloaded) {
      reloaded = true;
      location.reload();
    }
  });
}

start();
