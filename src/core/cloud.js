// Cliente mínimo do Firebase (auth anônima + Firestore, ambos via REST) só com fetch, sem dependências.
// Módulo puro, sem DOM. Sem config (apiKey/projectId vazios), `enabled` é false e nada vai para a rede.
//
// Dados no Firestore (as regras estão em firebase/firestore.rules):
//   players/{uid}                  nome + progresso (um JSON em texto)
//   players/{uid}/boards/{placar}  em quais placares o jogador está (para poder apagar tudo)
//   boards/{placar}/entries/{uid}  melhor resultado do jogador no placar (leitura pública)

const SESSION_KEY = 'cloud:session';
const EARLY_REFRESH_S = 60;
const AUTH_URL = 'https://identitytoolkit.googleapis.com/v1/accounts:signUp';
const TOKEN_URL = 'https://securetoken.googleapis.com/v1/token';
const FIRESTORE_URL = 'https://firestore.googleapis.com/v1/';

const str = (v) => ({ stringValue: String(v) });
const num = (v) => (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v });
const time = (ms) => ({ timestampValue: new Date(ms).toISOString() });
const readNum = (f) => Number(f?.integerValue ?? f?.doubleValue ?? 0);
const lastSegment = (name) => name.slice(name.lastIndexOf('/') + 1);
// ':' no caminho confunde as consultas do Firestore REST ("...:runQuery"), então vira '_' no id do documento.
const boardId = (board) => board.replaceAll(':', '_');

export function createCloud({ config, storage, fetchImpl = globalThis.fetch?.bind(globalThis), now = () => Date.now() }) {
  const enabled = Boolean(config?.apiKey && config?.projectId && fetchImpl);
  const root = enabled ? `projects/${config.projectId}/databases/(default)/documents` : '';
  let session = enabled ? storage.get(SESSION_KEY, null) : null;
  let pending = null;

  const nowS = () => Math.floor(now() / 1000);
  const enc = encodeURIComponent;
  const withKey = (url) => `${url}${url.includes('?') ? '&' : '?'}key=${enc(config.apiKey)}`;

  function keep(token, refreshToken, userId, expiresIn) {
    if (!token || !userId) throw new Error('Resposta de autenticação inválida');
    session = { access_token: token, refresh_token: refreshToken, user_id: userId, expires_at: nowS() + Number(expiresIn ?? 3600) };
    storage.set(SESSION_KEY, session);
    return session;
  }

  async function signUpAnonymously() {
    const res = await fetchImpl(withKey(AUTH_URL), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ returnSecureToken: true }),
    });
    if (!res.ok) throw new Error(`Falha ao criar sessão (${res.status})`);
    const body = await res.json();
    return keep(body.idToken, body.refreshToken, body.localId, body.expiresIn);
  }

  // Devolve null só se o token foi recusado de vez. Falha passageira lança erro,
  // para o jogador não trocar de conta (e perder o progresso na nuvem) por um soluço do servidor.
  async function refresh() {
    const res = await fetchImpl(withKey(TOKEN_URL), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${enc(session.refresh_token)}`,
    });
    if (res.status === 400) return null;
    if (!res.ok) throw new Error(`Falha ao renovar sessão (${res.status})`);
    const body = await res.json();
    return keep(body.id_token, body.refresh_token, body.user_id, body.expires_in);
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

  function call(path, { method = 'GET', body, token, keepalive } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    return fetchImpl(withKey(FIRESTORE_URL + path), {
      method,
      keepalive,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  // Chamada autenticada. Devolve null quando o documento não existe (404).
  async function api(path, opts = {}) {
    let s = await ensureSession();
    let res = await call(path, { ...opts, token: s.access_token });
    if (res.status === 401) {
      session = { ...s, expires_at: 0 };
      s = await ensureSession();
      res = await call(path, { ...opts, token: s.access_token });
    }
    if (res.status === 404 && (opts.method ?? 'GET') === 'GET') return null;
    if (!res.ok) throw new Error(`Falha na nuvem (${res.status})`);
    return res.json();
  }

  const boardPath = (board) => `${root}/boards/${enc(boardId(board))}`;
  const commit = (writes) => api(`${root}:commit`, { method: 'POST', body: { writes } });

  return {
    enabled,
    userId: () => session?.user_id ?? null,
    ensureSession,

    async pullPlayer() {
      const s = await ensureSession();
      const doc = await api(`${root}/players/${enc(s.user_id)}`);
      if (!doc) return null;
      const f = doc.fields ?? {};
      return { name: f.name?.stringValue ?? '', data: JSON.parse(f.data?.stringValue ?? '{}'), updated_at: f.updatedAt?.timestampValue };
    },

    async pushPlayer({ name, data }, { keepalive = false } = {}) {
      const s = await ensureSession();
      await api(`${root}/players/${enc(s.user_id)}`, {
        method: 'PATCH',
        body: { fields: { name: str(String(name ?? '').slice(0, 16)), data: str(JSON.stringify(data)), updatedAt: time(now()) } },
        keepalive,
      });
    },

    // Guarda o resultado se for o melhor do jogador e devolve a posição dele (1 = primeiro lugar).
    async submitScore({ board, rankBy, name, value, correct }) {
      const s = await ensureSession();
      const current = await api(`${boardPath(board)}/entries/${enc(s.user_id)}`);
      const old = current?.fields;
      const lower = rankBy === 'time';
      const improved = !old || (lower ? value < readNum(old.value) : value > readNum(old.value));
      const best = improved ? value : readNum(old.value);
      const cleanName = String(name ?? '').trim().slice(0, 16) || 'Jogador';

      if (improved || old.name?.stringValue !== cleanName) {
        await commit([
          {
            update: {
              name: `${root}/boards/${boardId(board)}/entries/${s.user_id}`,
              fields: {
                name: str(cleanName),
                value: num(best),
                correct: num(improved ? (correct ?? 0) : readNum(old.correct)),
                updatedAt: time(now()),
              },
            },
          },
          { update: { name: `${root}/players/${s.user_id}/boards/${boardId(board)}`, fields: {} } },
        ]);
      }

      const [row] = await api(`${boardPath(board)}:runAggregationQuery`, {
        method: 'POST',
        body: {
          structuredAggregationQuery: {
            structuredQuery: {
              from: [{ collectionId: 'entries' }],
              where: { fieldFilter: { field: { fieldPath: 'value' }, op: lower ? 'LESS_THAN' : 'GREATER_THAN', value: num(best) } },
            },
            aggregations: [{ alias: 'ahead', count: {} }],
          },
        },
      });
      return 1 + readNum(row?.result?.aggregateFields?.ahead);
    },

    // Apaga da nuvem tudo que é deste jogador (progresso e posições no ranking).
    async deleteMine() {
      const s = await ensureSession();
      const mine = `${root}/players/${s.user_id}`;
      for (;;) {
        const page = await api(`${root}/players/${enc(s.user_id)}/boards?pageSize=200`);
        const boards = (page?.documents ?? []).map((d) => lastSegment(d.name));
        if (boards.length === 0) break;
        await commit(boards.flatMap((board) => [
          { delete: `${root}/boards/${board}/entries/${s.user_id}` },
          { delete: `${mine}/boards/${board}` },
        ]));
      }
      await commit([{ delete: mine }]);
    },

    // Top do placar. Leitura pública: sem sessão usa só a chave de API.
    async topScores(board, rankBy, limit = 10) {
      const fresh = session && session.expires_at - nowS() > 5;
      const res = await call(`${boardPath(board)}:runQuery`, {
        method: 'POST',
        token: fresh ? session.access_token : undefined,
        body: {
          structuredQuery: {
            from: [{ collectionId: 'entries' }],
            orderBy: [{ field: { fieldPath: 'value' }, direction: rankBy === 'time' ? 'ASCENDING' : 'DESCENDING' }],
            limit,
          },
        },
      });
      if (!res.ok) throw new Error(`Falha na nuvem (${res.status})`);
      const rows = await res.json();
      return rows
        .filter((r) => r.document)
        .map(({ document }) => ({
          name: document.fields.name?.stringValue ?? 'Jogador',
          value: readNum(document.fields.value),
          correct: readNum(document.fields.correct),
          date: document.fields.updatedAt?.timestampValue,
          mine: Boolean(session) && lastSegment(document.name) === session.user_id,
        }));
    },
  };
}
