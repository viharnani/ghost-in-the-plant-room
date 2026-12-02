// Shared types for Ghost in the Plant Room

// Raw point from BMS/simulator
export type RawPoint = {
  name: string;
  value: number;
};

// Decoded point metadata
export type Decoded = {
  name: string;
  equipment: string;
  equipmentId: string;
  description: string;
  unit: string | null;
  brick: string;
  confidence: 'high' | 'medium' | 'low';
};

// Equipment types
export type Chiller = {
  id: string;
  running: boolean;
  kW: number;
};

export type Tower = {
  id: string;
  fanSpeed: number; // 0-100%
};

export type Pump = {
  id: string;
  running: boolean;
  speed: number; // 0-100%
};

export type Ahu = {
  id: string;
  fanSpeed: number; // 0-100%
  heatingValve: number; // 0-100%
  coolingValve: number; // 0-100%
};

export type Meter = {
  kWh: number; // cumulative
};

// Plant state
export type PlantState = {
  t: number; // sim epoch seconds
  seed: number;
  rngState: number;
  chillers: Chiller[];
  towers: Tower[];
  pumps: Pump[];
  ahus: Ahu[];
  meter: Meter;
  oat: number; // outside air temperature
  chws_t: number; // chilled water supply temperature
  chwr_t: number; // chilled water return temperature
  starts: Record<string, number[]>; // start timestamps for short-cycle rule
  loadPct?: number; // plant cooling load % (0-100), set by the simulator
};

// Fault types
export type FaultId =
  | 'nightTowerFan'
  | 'simultaneousHeatCool'
  | 'lowDeltaT'
  | 'shortCycle'
  | 'setpointDrift'
  | 'afterHoursAhu';

// Alert/waste detection
export type Alert = {
  id: string;
  rule: FaultId;
  title: string;
  equipmentId: string;
  evidence: {
    name: string;
    value: number;
    unit: string | null;
  }[];
  wasteKwh: number;
  wasteInr: number;
  per: 'night' | 'month';
  fix: string;
  since: number; // timestamp when alert started
  resolvedAt?: number; // timestamp when alert resolved
};

// Ghost answer
export type Answer = {
  text: string;
  cites: string[]; // point names cited
  source: 'rules' | 'ai' | 'none';
};

// Everything the Ghost needs to answer a question about "now"
export type Snapshot = {
  state: PlantState;
  points: RawPoint[];
  decoded: Decoded[];
  alerts: Alert[];
};
