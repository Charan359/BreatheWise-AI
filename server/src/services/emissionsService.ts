export type TransportModeId =
  | 'metro_transit'
  | 'bus'
  | 'ev_cab'
  | 'carpool'
  | 'cycling'
  | 'walking'
  | 'car_petrol';

export interface EmissionFactorDefinition {
  transportType: TransportModeId;
  label: string;
  factorValue: number; // kg CO2e per passenger-km
  unit: 'kg CO2e / passenger-km';
  occupancyAssumption: string;
  source: string;
  methodology: string;
  lastUpdated: string;
}

export const BASELINE_CAR_FACTOR_KG_PER_PKM = 0.170;

export const EMISSION_FACTORS: Record<TransportModeId, EmissionFactorDefinition> = {
  car_petrol: {
    transportType: 'car_petrol',
    label: 'Single-Occupancy Petrol Car (Baseline)',
    factorValue: 0.170,
    unit: 'kg CO2e / passenger-km',
    occupancyAssumption: '1 passenger (driver only)',
    source: 'UK DESNZ / DEFRA 2024 Greenhouse Gas Conversion Factors (Average Petrol Car)',
    methodology: 'Tank-to-wheel + well-to-tank average passenger car factor divided by 1 occupant.',
    lastUpdated: '2024-06-01',
  },
  carpool: {
    transportType: 'carpool',
    label: 'Carpool (Shared Petrol Car)',
    factorValue: 0.085,
    unit: 'kg CO2e / passenger-km',
    occupancyAssumption: '2 passengers sharing one average petrol car',
    source: 'Derived from UK DESNZ / DEFRA 2024 Average Petrol Car (0.170 / 2 occupants)',
    methodology: 'Vehicle emission factor divided equally across 2 occupants.',
    lastUpdated: '2024-06-01',
  },
  ev_cab: {
    transportType: 'ev_cab',
    label: 'Electric Cab / EV',
    factorValue: 0.047,
    unit: 'kg CO2e / passenger-km',
    occupancyAssumption: '1 passenger in battery-electric car (grid electricity mix)',
    source: 'UK DESNZ / DEFRA 2024 Greenhouse Gas Conversion Factors (Battery Electric Car)',
    methodology: 'Grid electricity generation + transmission losses per km for a standard BEV.',
    lastUpdated: '2024-06-01',
  },
  bus: {
    transportType: 'bus',
    label: 'Public Bus',
    factorValue: 0.102,
    unit: 'kg CO2e / passenger-km',
    occupancyAssumption: 'Average urban bus occupancy',
    source: 'UK DESNZ / DEFRA 2024 Greenhouse Gas Conversion Factors (Local Bus)',
    methodology: 'Average local bus fleet emissions allocated per passenger-km.',
    lastUpdated: '2024-06-01',
  },
  metro_transit: {
    transportType: 'metro_transit',
    label: 'Metro / Urban Rail',
    factorValue: 0.035,
    unit: 'kg CO2e / passenger-km',
    occupancyAssumption: 'Average urban metro / light rail load factor',
    source: 'UK DESNZ / DEFRA 2024 Greenhouse Gas Conversion Factors (Light Rail & Tram / National Rail)',
    methodology: 'Traction electricity emissions allocated per passenger-km across metro network.',
    lastUpdated: '2024-06-01',
  },
  cycling: {
    transportType: 'cycling',
    label: 'Cycling',
    factorValue: 0.0,
    unit: 'kg CO2e / passenger-km',
    occupancyAssumption: '1 rider (human-powered)',
    source: 'Zero direct tailpipe operational emissions (IPCC / DEFRA active travel convention)',
    methodology: 'Operational tailpipe emissions = 0 kg CO2e/km.',
    lastUpdated: '2024-06-01',
  },
  walking: {
    transportType: 'walking',
    label: 'Walking',
    factorValue: 0.0,
    unit: 'kg CO2e / passenger-km',
    occupancyAssumption: '1 pedestrian (human-powered)',
    source: 'Zero direct tailpipe operational emissions (IPCC / DEFRA active travel convention)',
    methodology: 'Operational tailpipe emissions = 0 kg CO2e/km.',
    lastUpdated: '2024-06-01',
  },
};

export const VALID_TRANSPORT_MODES = Object.keys(EMISSION_FACTORS) as TransportModeId[];

export function isValidTransportMode(mode: unknown): mode is TransportModeId {
  return typeof mode === 'string' && mode in EMISSION_FACTORS;
}

export interface EmissionsEstimate {
  transportType: TransportModeId;
  modeLabel: string;
  distanceKm: number;
  estimatedCO2eKg: number;
  baselineCarCO2eKg: number;
  estimatedAvoidedCO2eKg: number;
  factorValue: number;
  unit: string;
  source: string;
  methodologyNote: string;
  isEstimate: true;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/**
 * Computes transparent estimated emissions:
 *   Estimated emissions = Distance (km) * Applicable emission factor (kg CO2e / passenger-km)
 * Baseline for avoided emissions = Single-Occupancy Petrol Car (0.170 kg CO2e / passenger-km).
 */
export function calculateEmissionsEstimate(
  transportType: TransportModeId,
  distanceKm: number
): EmissionsEstimate {
  const factor = EMISSION_FACTORS[transportType];
  const safeDistance = Math.max(0, Number.isFinite(distanceKm) ? distanceKm : 0);

  const estimatedCO2eKg = round3(safeDistance * factor.factorValue);
  const baselineCarCO2eKg = round3(safeDistance * BASELINE_CAR_FACTOR_KG_PER_PKM);
  const estimatedAvoidedCO2eKg = round3(Math.max(0, baselineCarCO2eKg - estimatedCO2eKg));

  return {
    transportType,
    modeLabel: factor.label,
    distanceKm: round3(safeDistance),
    estimatedCO2eKg,
    baselineCarCO2eKg,
    estimatedAvoidedCO2eKg,
    factorValue: factor.factorValue,
    unit: factor.unit,
    source: factor.source,
    methodologyNote: `Estimate only: ${round3(safeDistance)} km × ${factor.factorValue} ${
      factor.unit
    }. Baseline comparison assumes a single-occupancy petrol car (${BASELINE_CAR_FACTOR_KG_PER_PKM} ${
      factor.unit
    }).`,
    isEstimate: true,
  };
}

export function listEmissionFactors(): EmissionFactorDefinition[] {
  return Object.values(EMISSION_FACTORS);
}
