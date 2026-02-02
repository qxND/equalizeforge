import type { Intent } from "@equalizeforge/schema";

export type EQBand = { freq: number; q: number; gainDb: number };
export type EngineOutput = { preampDb: number; bands: EQBand[] };

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// 10 bandas fixas (simples, defensável, fácil de exportar)
const BANDS: Array<{ freq: number; q: number }> = [
  { freq: 31, q: 1.0 },
  { freq: 62, q: 1.0 },
  { freq: 125, q: 1.0 },
  { freq: 250, q: 1.0 },
  { freq: 500, q: 1.0 },
  { freq: 1000, q: 1.0 },
  { freq: 2000, q: 1.0 },
  { freq: 4000, q: 1.0 },
  { freq: 8000, q: 1.0 },
  { freq: 16000, q: 1.0 },
];

// Mapeia um “nível” (0–1) para ganho em dB com limite seguro.
function featureToGainDb(x01: number, maxDb: number) {
  // 0.5 = neutro. >0.5 aumenta, <0.5 reduz.
  const centered = (x01 - 0.5) * 2; // -1..+1
  return clamp(centered * maxDb, -maxDb, maxDb);
}

export function generateEQ(intent: Intent): EngineOutput {
  // segurança global: limita o quanto a EQ pode mexer
  const MAX_DB = 6.0; // teto do MVP: seguro e “não destrói” áudio
  const HEADROOM_DB = 1.5;

  // dynamic_range alto => EQ mais sutil
  const dr = intent.mode === "music" ? intent.features.dynamic_range : intent.features.dynamic_range;
  const subtleFactor = lerp(1.0, 0.6, dr); // DR=1 => 60% da intensidade

  // ganhos por “regiões”
  let low = 0, lowMid = 0, mid = 0, highMid = 0, high = 0;

  if (intent.mode === "music") {
    const f = intent.features;
    low     += featureToGainDb(f.bass, MAX_DB) * subtleFactor;
    mid     += featureToGainDb(f.vocals, MAX_DB * 0.8) * subtleFactor;
    high    += featureToGainDb(f.brightness, MAX_DB * 0.7) * subtleFactor;

    // energia puxa leve “smile” (graves+agudos)
    const energy = featureToGainDb(f.energy, MAX_DB * 0.5) * subtleFactor;
    low  += energy;
    high += energy;

    // harshness reduz região de presença/aspereza
    const tame = featureToGainDb(1 - f.harshness, MAX_DB * 0.6) * subtleFactor; 
    // se harshness alto => 1-harshness baixo => tame negativo => reduz mais
    highMid += tame;
  } else {
    const f = intent.features;
    low     += featureToGainDb(f.bass, MAX_DB * 0.8) * subtleFactor;
    mid     += featureToGainDb(f.dialogue, MAX_DB * 0.9) * subtleFactor;
    high    += featureToGainDb(f.brightness, MAX_DB * 0.6) * subtleFactor;

    const impact = featureToGainDb(f.impact, MAX_DB * 0.4) * subtleFactor;
    low += impact;

    const tame = featureToGainDb(1 - f.harshness, MAX_DB * 0.6) * subtleFactor;
    highMid += tame;
  }

  // Distribuição simples nas 10 bandas
  const gains: number[] = [
    low * 0.9,     // 31
    low,           // 62
    low * 0.7,     // 125
    lowMid * 0.4,  // 250
    lowMid * 0.2,  // 500
    mid * 0.6,     // 1k
    mid,           // 2k
    highMid,       // 4k
    high * 0.8,    // 8k
    high * 0.6     // 16k
  ].map(g => clamp(g, -MAX_DB, MAX_DB));

  const bands: EQBand[] = BANDS.map((b, i) => ({
    freq: b.freq,
    q: b.q,
    gainDb: Number(gains[i].toFixed(2)),
  }));

  const maxPositive = Math.max(0, ...bands.map(b => b.gainDb));
  const preampDb = Number((-(maxPositive + HEADROOM_DB)).toFixed(2));

  return { preampDb, bands };
}
