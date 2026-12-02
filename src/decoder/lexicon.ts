// BMS lexicon: equipment prefixes and suffix dictionary
// Based on .kiro/steering/bms-domain.md

/**
 * Equipment prefix dictionary
 * Maps BMS tag prefixes to human-readable equipment names
 */
export const EQUIPMENT: Record<string, string> = {
  // Chillers
  CH1: 'Chiller 1',
  CH2: 'Chiller 2',
  
  // Cooling towers
  CT1: 'Cooling Tower 1',
  CT2: 'Cooling Tower 2',
  
  // Chilled water pumps
  CHWP1: 'Chilled Water Pump 1',
  CHWP2: 'Chilled Water Pump 2',
  
  // Condenser water pumps
  CDWP1: 'Condenser Water Pump 1',
  
  // Air handling units
  AHU1: 'Air Handling Unit 1',
  AHU2: 'Air Handling Unit 2',
  AHU3: 'Air Handling Unit 3',
  
  // Energy meters
  EM_MAIN: 'Main Energy Meter',
  MTR: 'Main Energy Meter',
  
  // Standalone sensors and temperature points
  OAT: 'Outside Air Temperature',
  CHWS_T: 'Chilled Water Supply Temperature',
  CHWR_T: 'Chilled Water Return Temperature',
};

/**
 * Suffix metadata
 * Description, unit, and Brick class for each known suffix pattern
 */
export type SuffixMetadata = {
  description: string;
  unit: string | null;
  brick: string;
};

export const SUFFIXES: Record<string, SuffixMetadata> = {
  // Power and energy
  KW: {
    description: 'Power',
    unit: 'kW',
    brick: 'Electric_Power_Sensor',
  },
  KWH: {
    description: 'Energy',
    unit: 'kWh',
    brick: 'Energy_Sensor',
  },
  
  // Status and alarms
  STS: {
    description: 'Run Status',
    unit: null,
    brick: 'Run_Status',
  },
  STAT: {
    description: 'Run Status',
    unit: null,
    brick: 'Run_Status',
  },
  ALM: {
    description: 'Alarm',
    unit: null,
    brick: 'Alarm',
  },
  
  // Load
  LOAD: {
    description: 'Load',
    unit: '%',
    brick: 'Load_Sensor',
  },
  
  // Air temperatures
  SAT: {
    description: 'Supply Air Temperature',
    unit: '°C',
    brick: 'Supply_Air_Temperature_Sensor',
  },
  RAT: {
    description: 'Return Air Temperature',
    unit: '°C',
    brick: 'Return_Air_Temperature_Sensor',
  },
  
  // Chilled water temperatures (as suffixes)
  CHWS_T: {
    description: 'Chilled Water Supply Temperature',
    unit: '°C',
    brick: 'Chilled_Water_Supply_Temperature_Sensor',
  },
  CHWR_T: {
    description: 'Chilled Water Return Temperature',
    unit: '°C',
    brick: 'Chilled_Water_Return_Temperature_Sensor',
  },
  
  // Condenser water temperatures
  CWS_T: {
    description: 'Condenser Water Supply Temperature',
    unit: '°C',
    brick: 'Condenser_Water_Supply_Temperature_Sensor',
  },
  CWR_T: {
    description: 'Condenser Water Return Temperature',
    unit: '°C',
    brick: 'Condenser_Water_Return_Temperature_Sensor',
  },
  
  // Control commands - speeds and drives
  VFD_SPD: {
    description: 'Drive Speed',
    unit: '%',
    brick: 'Speed_Sensor',
  },
  FAN_SPD: {
    description: 'Fan Speed',
    unit: '%',
    brick: 'Fan_Speed_Sensor',
  },
  
  // Control commands - valves
  CHW_VLV: {
    description: 'Chilled Water Valve Position',
    unit: '%',
    brick: 'Chilled_Water_Valve_Command',
  },
  CLG_VLV: {
    description: 'Cooling Valve Position',
    unit: '%',
    brick: 'Valve_Position_Sensor',
  },
  HTG_VLV: {
    description: 'Heating Valve Position',
    unit: '%',
    brick: 'Valve_Position_Sensor',
  },
  
  // Occupancy
  OCC: {
    description: 'Occupancy Mode',
    unit: null,
    brick: 'Occupancy_Status',
  },
};
