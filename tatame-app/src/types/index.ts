export type BeltColor = 'white' | 'blue' | 'purple' | 'brown' | 'black';
export type TrainingType = 'Kimono' | 'No-Gi' | 'Aberto' | 'Competição';

export interface Training {
  id: string;
  date: string; // YYYY-MM-DD
  type: TrainingType;
  notes?: string;
  weight?: number;
  tags?: string[]; // técnicas/posições marcadas na anotação (ex.: "armlock", "passagem")
}

// Valores por faixa colorida (a preta não entra: seus graus são por tempo, não por aulas).
export interface BeltRuleValues {
  white: number;
  blue: number;
  purple: number;
  brown: number;
}

// Regras de graduação — específicas de cada academia/federação.
// Opcional no perfil: quando ausente, o app usa DEFAULT_GRADUATION_RULES (padrão Alliance).
export interface GraduationRules {
  classesPerDegree: BeltRuleValues; // aulas necessárias por grau, por faixa
  degreesPerBelt: BeltRuleValues;   // graus até trocar de faixa, por faixa
  minStayYears: BeltRuleValues;     // anos mínimos de permanência na faixa ANTES de poder avançar para a próxima
}

export interface UserProfile {
  belt: BeltColor;
  beltStartDate: string; // YYYY-MM-DD
  weeklyGoal: number;
  minimumWeekly: number;
  graduationRules?: GraduationRules;
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  value: number; // kg
}

export interface AppState {
  profile: UserProfile;
  trainings: Training[];
  weights: WeightEntry[];
}
