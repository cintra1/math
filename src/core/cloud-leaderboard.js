// Ranking global por cima do ranking local. O local continua valendo (instantâneo e offline);
// quando há nuvem, os resultados sobem para o placar global e o ranking mostra o top 10 de todo mundo.
// Envios que falham (sem internet) ficam numa fila e são reenviados depois. Módulo puro, sem DOM.

const OUTBOX_KEY = 'cloud:outbox';
const MAX_OUTBOX = 50;

export function createCloudLeaderboard(local, cloud, storage) {
  const readOutbox = () => {
    const v = storage.get(OUTBOX_KEY, []);
    return Array.isArray(v) ? v : [];
  };

  function enqueue(item) {
    const queued = readOutbox().find((x) => x.board === item.board);
    // Na fila fica o melhor resultado de cada placar, não o mais recente.
    if (queued && (item.rankBy === 'time' ? queued.value < item.value : queued.value > item.value)) return;
    const next = [...readOutbox().filter((x) => x.board !== item.board), item].slice(-MAX_OUTBOX);
    storage.set(OUTBOX_KEY, next);
  }

  return {
    ...local,
    cloud: cloud.enabled,

    // Envia o resultado ao placar global. Devolve a posição (1 = primeiro) ou null (sem nuvem/offline).
    async submit(key, entry, rankBy) {
      if (!cloud.enabled) return null;
      const item = { board: key, rankBy, name: entry.name, value: entry.value, correct: entry.correct ?? 0 };
      try {
        return await cloud.submitScore(item);
      } catch {
        enqueue(item);
        return null;
      }
    },

    // Reenvia o que ficou pendente. Devolve quantos subiram.
    async flushOutbox() {
      if (!cloud.enabled) return 0;
      let sent = 0;
      for (const item of readOutbox()) {
        try {
          await cloud.submitScore(item);
          storage.set(OUTBOX_KEY, readOutbox().filter((x) => x.board !== item.board));
          sent++;
        } catch {
          break;
        }
      }
      return sent;
    },

    // Top 10: da nuvem quando dá; senão os recordes deste aparelho.
    async fetchTop(key, rankBy) {
      if (cloud.enabled) {
        try {
          return { entries: await cloud.topScores(key, rankBy), source: 'cloud' };
        } catch {
          // cai para o local
        }
      }
      return { entries: local.list(key), source: 'local' };
    },
  };
}
