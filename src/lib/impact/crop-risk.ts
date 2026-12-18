export interface CropWeatherInput {
  district: string;
  rainfallMm?: number;
  windKph?: number;
  cloudCoverPct?: number;
  crop?: string;
  dataAvailable?: boolean;
}
export interface CropRiskResult {
  district: string;
  crop: string;
  score: number | null;
  level: 'low' | 'moderate' | 'high' | 'unavailable';
  factors: string[];
  foodSupplyNote: string;
  limitation: string;
}
export const CROP_RISK_LIMITATION =
  'Weather exposure screening only. It is not a crop-loss, yield, harvest or food-price forecast; local crop stage, soil, irrigation and observed damage are not modelled.';

export function assessCropWeatherRisk(input: CropWeatherInput): CropRiskResult {
  if (input.dataAvailable === false ||
      (input.rainfallMm == null && input.windKph == null && input.cloudCoverPct == null)) {
    return { district: input.district, crop: input.crop ?? 'unspecified', score: null, level: 'unavailable',
      factors: ['Weather observations unavailable.'], foodSupplyNote: 'Food-supply exposure cannot be assessed without weather observations.',
      limitation: CROP_RISK_LIMITATION };
  }
  let score = 0;
  const factors: string[] = [];
  const rain = Math.max(0, input.rainfallMm ?? 0);
  const wind = Math.max(0, input.windKph ?? 0);
  const cloud = Math.min(100, Math.max(0, input.cloudCoverPct ?? 0));
  if (rain >= 100) { score += 45; factors.push(`Heavy rainfall observation: ${rain} mm (+45).`); }
  else if (rain >= 50) { score += 25; factors.push(`Elevated rainfall observation: ${rain} mm (+25).`); }
  if (wind >= 60) { score += 35; factors.push(`Strong wind observation: ${wind} km/h (+35).`); }
  else if (wind >= 40) { score += 20; factors.push(`Elevated wind observation: ${wind} km/h (+20).`); }
  if (cloud >= 90) { score += 10; factors.push(`Very high cloud cover: ${cloud}% (+10).`); }
  score = Math.min(100, score);
  const level = score >= 60 ? 'high' : score >= 25 ? 'moderate' : 'low';
  return { district: input.district, crop: input.crop ?? 'unspecified', score, level, factors,
    foodSupplyNote: score >= 25
      ? 'Weather conditions may disrupt local crop operations or transport; any food-supply effect needs confirmation from crop and market data.'
      : 'No threshold-level weather exposure detected in the supplied observations; this does not establish that crops are unaffected.',
    limitation: CROP_RISK_LIMITATION };
}
