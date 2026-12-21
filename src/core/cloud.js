// Cliente mínimo do Supabase (auth anônima + REST) só com fetch, sem dependências. Módulo puro, sem DOM.
// Sem config (url/anonKey vazios), `enabled` é false e nenhuma chamada de rede é feita.

const SESSION_KEY = 'cloud:session';
const EARLY_REFRESH_S = 60;

export function createCloud({ config, storage, fetchImpl = globalThis.fetch?.bind(globalThis), now = () => Date.now() }) {
  const enabled = Boolean(config?.url && config?.anonKey && fetchImpl);
  const base = enabled ? config.url.replace(/\/+$/, '') : '';
  let session = enabled ? storage.get(SESSION_KEY, null) : null;
  let pending = null;

  const nowS = () => Math.floor(now() / 1000);

  function keep(next) {
    session = next;
    storage.set(SESSION_KEY, next);
    return next;
  }

  function toSession(body) {
    if (!body?.access_token || !body?.user?.id) throw new Error('Resposta de autenticação inválida');
    return {
      access_token: body.access_token,
      refresh_token: body.refresh_token,
      expires_at: body.expires_at ?? nowS() + (body.expires_in ?? 3600),
      user_id: body.user.id,
    };
  }

  async function call(path, { method = 'GET', headers = {}, body, token, keepalive } = {}) {
    return fetchImpl(base + path, {
      method,
      keepalive,
      headers: {
        apikey: config.anonKey,
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token ?? config.anonKey}`,
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async function signUpAnonymously() {
    const res = await call('/auth/v1/signup', { method: 'POST', body: { data: {} } });
    if (!res.ok) throw new Error(`Falha ao criar sessão (${res.status})`);
    return keep(toSession(await res.json()));
  }

  async function refresh() {
    const res = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh_token } });
    if (!res.ok) return null;
    return keep(toSession(await res.json()));
  }

  // Sessão válida: reaproveita, renova perto de vencer ou cria uma nova (anônima).
  function ensureSession() {
    if (!enabled) return Promise.reject(new Error('Nuvem desativada'));
    if (session && session.expires_at - nowS() > EARLY_REFRESH_S) return Promise.resolve(session);
    pending ??= (async () => {
      try {
        if (session?.refresh_token) {
          const renewed = await refresh();
          if (renewed) return renewed;
        }
        return await signUpAnonymously();
      } finally {
        pending = null;
      }
    })();
    return pending;
  }

  async function api(path, opts = {}) {
    let s = await ensureSession();
    let res = await call(path, { ...opts, token: s.access_token });
    if (res.status === 401) {
      session = { ...s, expires_at: 0 };
      s = await ensureSession();
      res = await call(path, { ...opts, token: s.access_token });
    }
    if (!res.ok) throw new Error(`Falha na nuvem (${res.status})`);
    return res.status === 204 ? null : res.json().catch(() => null);
  }

  const enc = encodeURIComponent;

  return {
    enabled,
    userId: () => session?.user_id ?? null,
    ensureSession,

    async pullPlayer() {
      const rows = await api('/rest/v1/players?select=name,data,updated_at&limit=1');
      return Array.isArray(rows) && rows[0] ? rows[0] : null;
    },

    async pushPlayer({ name, data }, { keepalive = false } = {}) {
      const s = await ensureSession();
      await api('/rest/v1/players', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: { id: s.user_id, name: String(name ?? '').slice(0, 16), data, updated_at: new Date(now()).toISOString() },
        keepalive,
      });
    },

    // Devolve a posição (1 = primeiro lugar) depois de guardar o melhor resultado do jogador no placar.
    async submitScore({ board, rankBy, name, value, correct }) {
      const position = await api('/rest/v1/rpc/submit_score', {
        method: 'POST',
        body: { p_board: board, p_rank_by: rankBy, p_name: name, p_value: value, p_correct: correct ?? 0 },
      });
      return typeof position === 'number' ? position : null;
    },

    // Apaga da nuvem tudo que é deste jogador (progresso e posições no ranking).
    async deleteMine() {
      const s = await ensureSession();
      await api(`/rest/v1/scores?player_id=eq.${enc(s.user_id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      await api(`/rest/v1/players?id=eq.${enc(s.user_id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
    },

    // Top do placar. Leitura pública: sem sessão usa só a chave anon.
    async topScores(board, rankBy, limit = 10) {
      const order = rankBy === 'time' ? 'asc' : 'desc';
      const path = `/rest/v1/scores?board=eq.${enc(board)}&select=player_id,name,value,correct,updated_at&order=value.${order},updated_at.asc&limit=${limit}`;
      const fresh = session && session.expires_at - nowS() > 5;
      const res = await call(path, { token: fresh ? session.access_token : undefined });
      if (!res.ok) throw new Error(`Falha na nuvem (${res.status})`);
      const rows = await res.json();
      return rows.map((r) => ({
        name: r.name,
        value: Number(r.value),
        correct: r.correct,
        date: r.updated_at,
        mine: Boolean(session) && r.player_id === session.user_id,
      }));
    },
  };
}
