// Texto de compartilhamento do resultado (puro, sem DOM).
import { formatNumber } from './format.js';

// 42300 → '42,3 s' (uma casa decimal, vírgula).
function formatSecondsText(ms) {
  const seconds = (Math.max(0, Number(ms) || 0) / 1000).toFixed(1).replace('.', ',');
  return `${seconds} s`;
}

// '2026-12-21' → '21/12/2026'
function formatDateKey(dateKey) {
  const [y, m, d] = String(dateKey).split('-');
  return `${d}/${m}/${y}`;
}

// labels = { operation: 'Multiplicação', difficulty: 'Médio' }
export function shareText(result, mode, url, labels) {
  const answered = result.answered ?? result.correct;
  const tail = `Consegue bater? ${url}`;

  if (mode.id === 'daily' || result.modeId === 'daily') {
    const date = formatDateKey(result.dateKey);
    return `Math Sprint 📅 Desafio Diário ${date} — ${formatSecondsText(result.totalTimeMs)} (${result.correct}/${answered} acertos). ${tail}`;
  }

  const head = `Math Sprint ${mode.icon} ${mode.name} · ${labels.operation} · ${labels.difficulty}`;

  if (mode.rankBy === 'time') {
    return `${head} — ${formatSecondsText(result.totalTimeMs)} (${result.correct}/${answered} acertos). ${tail}`;
  }

  return `${head} — ${formatNumber(result.score)} pontos (${result.correct} acertos). ${tail}`;
}
