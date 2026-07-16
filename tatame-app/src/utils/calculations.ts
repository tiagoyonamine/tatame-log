import type { BeltColor, BeltRuleValues, GraduationRules, Training } from '../types';

// Regras padrão (Alliance): aulas por grau variam por faixa (branca 30, azul 65, roxa 75,
// marrom 85), 4 graus por faixa; 2 anos mínimo na azul, 1,5 na roxa, 1 na marrom antes de avançar.
export const DEFAULT_GRADUATION_RULES: GraduationRules = {
  classesPerDegree: { white: 30, blue: 65, purple: 75, brown: 85 },
  degreesPerBelt: { white: 4, blue: 4, purple: 4, brown: 4 },
  minStayYears: { white: 0, blue: 2, purple: 1.5, brown: 1 },
};

export const BELT_ORDER: BeltColor[] = ['white', 'blue', 'purple', 'brown', 'black'];

function addYears(date: Date, years: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + Math.round(years * 365.25));
  return d;
}

// Retorna a data local (YYYY-MM-DD) de um Date, sem passar por UTC.
export function toYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Returns Monday 00:00:00 of the week containing `date`
export function getWeekStart(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function getWeekTrainings(trainings: Training[], date: Date = new Date()): Training[] {
  const start = getWeekStart(date);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return trainings.filter(t => {
    const d = new Date(t.date + 'T12:00:00');
    return d >= start && d < end;
  });
}

// Consecutive weeks (going back from now) where training count >= minPerWeek.
// Skips the current week if it hasn't reached minimum yet (week still in progress).
export function getWeekStreak(trainings: Training[], minPerWeek = 2): number {
  const today = new Date();
  let streak = 0;
  let foundStart = false;

  for (let weeksBack = 0; weeksBack <= 104; weeksBack++) {
    const ref = new Date(today);
    ref.setDate(ref.getDate() - weeksBack * 7);
    const count = getWeekTrainings(trainings, ref).length;

    if (count >= minPerWeek) {
      foundStart = true;
      streak++;
    } else if (foundStart) {
      break;
    }
    // if !foundStart and count < min: keep searching backward
  }

  return streak;
}

export function getCurrentDegree(
  totalClasses: number,
  belt: BeltColor,
  rules: GraduationRules = DEFAULT_GRADUATION_RULES,
): number {
  const classesPerDegree = rules.classesPerDegree[belt as keyof BeltRuleValues];
  const degreesPerBelt = rules.degreesPerBelt[belt as keyof BeltRuleValues];
  if (classesPerDegree === undefined || degreesPerBelt === undefined) return 0;
  return Math.min(degreesPerBelt, Math.floor(totalClasses / classesPerDegree));
}

// ─────────────────────────────────────────────
// RITMO (treinos/semana) — métrica principal
// ─────────────────────────────────────────────

// Defaults (fallback). As zonas reais vêm do perfil: minimumWeekly e weeklyGoal.
export const PACE_MIN = 2;   // abaixo = ritmo baixo / risco
export const PACE_IDEAL = 4;  // igual ou acima = acelerado

export type PaceZone = 'low' | 'healthy' | 'fast';

export function getPaceZone(pace: number, min = PACE_MIN, ideal = PACE_IDEAL): PaceZone {
  if (pace < min) return 'low';
  if (pace >= ideal) return 'fast';
  return 'healthy';
}

export interface WeekBucket {
  start: Date;
  count: number;
  isCurrent: boolean;
}

// Todas as semanas (seg–dom) do primeiro treino até a semana atual, em ordem cronológica.
export function getWeekBuckets(trainings: Training[]): WeekBucket[] {
  if (trainings.length === 0) return [];
  const sorted = [...trainings].sort((a, b) => a.date.localeCompare(b.date));
  const firstStart = getWeekStart(new Date(sorted[0].date + 'T12:00:00'));
  const currentStart = getWeekStart(new Date());

  const buckets: WeekBucket[] = [];
  const cursor = new Date(firstStart);
  while (cursor <= currentStart) {
    const start = new Date(cursor);
    const end = new Date(cursor);
    end.setDate(end.getDate() + 7);
    const count = trainings.filter(t => {
      const d = new Date(t.date + 'T12:00:00');
      return d >= start && d < end;
    }).length;
    buckets.push({ start, count, isCurrent: start.getTime() === currentStart.getTime() });
    cursor.setDate(cursor.getDate() + 7);
  }
  return buckets;
}

export interface PaceAnalysis {
  weeks: WeekBucket[];       // todas as semanas (cronológico)
  closedWeeks: WeekBucket[]; // semanas fechadas (exclui a atual em andamento)
  recentPace: number;        // média das últimas 4 semanas fechadas
  avgPace: number;           // média de todas as semanas fechadas
  vsAvg: number;             // recentPace - avgPace
  streak: number;            // semanas consecutivas com ≥1 treino
  zone: PaceZone;
}

function meanCount(arr: WeekBucket[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((s, w) => s + w.count, 0) / arr.length;
}

export function getPaceAnalysis(
  trainings: Training[],
  paceMin = PACE_MIN,
  paceIdeal = PACE_IDEAL,
): PaceAnalysis {
  const weeks = getWeekBuckets(trainings);
  const closedWeeks = weeks.filter(w => !w.isCurrent);
  const recentPace = meanCount(closedWeeks.slice(-4));
  const avgPace = meanCount(closedWeeks);
  return {
    weeks,
    closedWeeks,
    recentPace,
    avgPace,
    vsAvg: recentPace - avgPace,
    streak: getWeekStreak(trainings, 1),
    zone: getPaceZone(recentPace, paceMin, paceIdeal),
  };
}

export interface PaceProjection {
  remaining: number;
  weeks: number | null;   // ceil(remaining / pace); null se ritmo ≤ 0
  etaDate: Date | null;
  minDateBound: boolean;  // true quando a ETA está travada por data mínima, não pelo ritmo
}

// Projeta quando se atinge `targetClasses` mantendo `pace` treinos/semana.
export function projectAtPace(
  currentClasses: number,
  targetClasses: number,
  pace: number,
  notBefore?: Date,
): PaceProjection {
  const remaining = Math.max(0, targetClasses - currentClasses);
  if (remaining === 0) return { remaining: 0, weeks: 0, etaDate: new Date(), minDateBound: false };
  if (pace <= 0) return { remaining, weeks: null, etaDate: null, minDateBound: false };

  const weeksRaw = Math.ceil(remaining / pace);
  let etaDate = new Date();
  etaDate.setDate(etaDate.getDate() + weeksRaw * 7);

  // Respeita uma data mínima (ex.: elegibilidade da faixa roxa)
  let weeks = weeksRaw;
  let minDateBound = false;
  if (notBefore && etaDate < notBefore) {
    etaDate = new Date(notBefore);
    weeks = Math.max(0, Math.ceil((notBefore.getTime() - Date.now()) / (7 * 24 * 60 * 60 * 1000)));
    minDateBound = true;
  }
  return { remaining, weeks, etaDate, minDateBound };
}

// Projeta a data mais cedo fisicamente possível: 1 treino por dia, sem arredondar em
// semanas (diferente de projectAtPace). Usado só para o próximo grau (a meta imediata),
// onde "daqui a poucos dias" é uma resposta útil — não faz sentido para faixas inteiras.
export function projectAtDailyPace(currentClasses: number, targetClasses: number): PaceProjection {
  const remaining = Math.max(0, targetClasses - currentClasses);
  if (remaining === 0) return { remaining: 0, weeks: 0, etaDate: new Date(), minDateBound: false };
  const etaDate = new Date();
  etaDate.setDate(etaDate.getDate() + remaining);
  return { remaining, weeks: null, etaDate, minDateBound: false };
}

// ─────────────────────────────────────────────
// CADEIA DE FAIXAS: da faixa atual até a preta
// ─────────────────────────────────────────────

export interface BeltMilestone {
  key: BeltColor;
  target: number;
  proj: PaceProjection;
}

// Aulas necessárias para completar uma faixa inteira (todos os graus dela).
function beltTotalClasses(belt: BeltColor, rules: GraduationRules): number {
  const classesPerDegree = rules.classesPerDegree[belt as keyof BeltRuleValues] ?? 0;
  const degreesPerBelt = rules.degreesPerBelt[belt as keyof BeltRuleValues] ?? 0;
  return classesPerDegree * degreesPerBelt;
}

// Projeta as faixas seguintes à atual, até a preta, num único ritmo (`pace` treinos/semana).
// Cada faixa tem seu próprio total de aulas (`classesPerDegree × degreesPerBelt`, que varia por
// faixa); os alvos são cumulativos a partir da faixa atual e cada uma herda a data mínima da
// anterior + tempo mínimo de permanência configurado.
// Retorna [] se a faixa atual já for a preta (ou não reconhecida).
export function getNextBeltChain(
  totalClasses: number,
  pace: number,
  currentBelt: BeltColor,
  beltStartDate: string,
  rules: GraduationRules = DEFAULT_GRADUATION_RULES,
): BeltMilestone[] {
  const idx = BELT_ORDER.indexOf(currentBelt);
  if (idx === -1 || idx === BELT_ORDER.length - 1) return [];

  const milestones: BeltMilestone[] = [];
  let notBefore: Date | undefined = addYears(
    new Date(beltStartDate + 'T12:00:00'),
    rules.minStayYears[currentBelt as keyof BeltRuleValues] ?? 0,
  );
  let cumulativeTarget = 0;

  for (let i = idx + 1; i < BELT_ORDER.length; i++) {
    const belt = BELT_ORDER[i];
    cumulativeTarget += beltTotalClasses(BELT_ORDER[i - 1], rules);
    const proj = projectAtPace(totalClasses, cumulativeTarget, pace, notBefore);
    milestones.push({ key: belt, target: cumulativeTarget, proj });
    const stayYears = rules.minStayYears[belt as keyof BeltRuleValues];
    notBefore = proj.etaDate && stayYears ? addYears(proj.etaDate, stayYears) : notBefore;
  }
  return milestones;
}

// "ago 2026"
export function formatEta(date: Date): string {
  const m = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
  return `${m} ${date.getFullYear()}`;
}

const MONTH_ABBR = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

// "15 ago 2026" — data completa, para a leitura de "possibilidade"
export function formatEtaFull(date: Date): string {
  return `${String(date.getDate()).padStart(2, '0')} ${MONTH_ABBR[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatNumber(n: number, decimals = 1): string {
  return n.toFixed(decimals).replace('.', ',');
}

// ─────────────────────────────────────────────
// TENDÊNCIA MENSAL e DISTRIBUIÇÃO POR DIA DA SEMANA
// ─────────────────────────────────────────────

export interface MonthBucket {
  key: string;   // "YYYY-MM"
  label: string; // "mar"
  count: number;
  isCurrent: boolean;
}

// Todos os meses (cronológico) do primeiro treino até o mês atual.
export function getMonthBuckets(trainings: Training[]): MonthBucket[] {
  if (trainings.length === 0) return [];
  const sorted = [...trainings].sort((a, b) => a.date.localeCompare(b.date));
  const [fy, fm] = sorted[0].date.slice(0, 7).split('-').map(Number);
  const now = new Date();
  const cy = now.getFullYear();
  const cm = now.getMonth() + 1;

  const byMonth = new Map<string, number>();
  for (const t of trainings) {
    const key = t.date.slice(0, 7);
    byMonth.set(key, (byMonth.get(key) ?? 0) + 1);
  }

  const buckets: MonthBucket[] = [];
  let y = fy, m = fm;
  while (y < cy || (y === cy && m <= cm)) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    buckets.push({
      key,
      label: MONTH_ABBR[m - 1],
      count: byMonth.get(key) ?? 0,
      isCurrent: y === cy && m === cm,
    });
    m++;
    if (m > 12) { m = 1; y++; }
  }
  return buckets;
}

// Projeção simples do mês corrente: mantendo o ritmo diário já observado,
// quantos treinos o mês deve fechar. null se não houver mês corrente nos buckets.
export function projectCurrentMonth(months: MonthBucket[]): number | null {
  const current = months[months.length - 1];
  if (!current || !current.isCurrent) return null;
  const now = new Date();
  const daysElapsed = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  if (daysElapsed <= 0) return null;
  return Math.round((current.count / daysElapsed) * daysInMonth);
}

export interface WeekdayStat {
  weekday: number; // 0=Dom .. 6=Sáb
  label: string;
  count: number;
}

const WEEKDAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// Distribuição de presença por dia da semana (Dom–Sáb na exibição,
// indexado 0=Dom..6=Sáb como Date.getDay()). Reflete presença histórica,
// não "faltas" — o app não sabe de treinos que não aconteceram.
export function getWeekdayDistribution(trainings: Training[]): WeekdayStat[] {
  const counts = new Array(7).fill(0);
  for (const t of trainings) {
    const d = new Date(t.date + 'T12:00:00');
    counts[d.getDay()]++;
  }
  return counts.map((count, weekday) => ({ weekday, label: WEEKDAY_LABELS[weekday], count }));
}

// Returns local date string (YYYY-MM-DD) for today.
// Importante: NÃO usar toISOString() aqui — ele converte para UTC, e como
// São Paulo é UTC-3, a partir de ~21h o "hoje" pularia para o dia seguinte.
export function today(): string {
  return toYMD(new Date());
}
