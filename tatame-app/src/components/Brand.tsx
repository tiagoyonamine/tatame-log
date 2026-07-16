import type { BeltColor } from '../types';

// Identidade tatame.log — wordmark em Helvetica bold (fonte de sistema) + device da faixa
// (banda com ponteira e graus). O favicon e os ícones PWA em public/
// derivam da mesma geometria (faixa diagonal).

/** Wordmark "tatame.log" — tamanho e cor via className (font-size / text-*). */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`font-logo font-bold tracking-[-0.035em] leading-none whitespace-nowrap ${className}`}>
      tatame<span className="text-blue-500">.</span>log
    </span>
  );
}

const BELT_BAND: Record<BeltColor, string> = {
  white:  '#e2e8f0',
  blue:   '#3b82f6',
  purple: '#a855f7',
  brown:  '#92400e',
  black:  '#1e293b',
};

interface BeltDeviceProps {
  belt?: BeltColor;
  /** Número de graus (listras brancas na ponteira). */
  degrees?: number;
  width?: number;
  className?: string;
}

/**
 * Device da faixa: banda na cor da graduação, ponteira (preta — vermelha na
 * faixa preta) e listras de grau. Proporção fixa 22:1.
 */
export function BeltDevice({ belt = 'blue', degrees = 0, width = 190, className }: BeltDeviceProps) {
  const VW = 220; // viewBox width
  const VH = 10;
  const band = BELT_BAND[belt] ?? BELT_BAND.blue;
  const tip = belt === 'black' ? '#b91c1c' : '#0b0f1a';
  const tipW = 46;
  const tipRight = 12; // sobra de banda depois da ponteira, como na faixa real
  const stripeW = 4;
  const stripeGap = 4.5;
  const stripes = Array.from({ length: Math.max(0, Math.min(degrees, 6)) }, (_, i) =>
    VW - tipRight - 13 - stripeW - i * (stripeW + stripeGap)
  );
  return (
    <svg
      width={width}
      height={(width / VW) * VH}
      viewBox={`0 0 ${VW} ${VH}`}
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width={VW} height={VH} rx="2" fill={band} />
      <rect x={VW - tipRight - tipW} width={tipW} height={VH} fill={tip} />
      {stripes.map(x => (
        <rect key={x} x={x} width={stripeW} height={VH} fill="#ffffff" />
      ))}
    </svg>
  );
}
