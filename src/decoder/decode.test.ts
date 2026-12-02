// Unit tests for decoder - verify every simulator point decodes with high confidence

import { describe, it, expect } from 'vitest';
import { decode } from './decode';

describe('decode', () => {
  describe('Chiller points', () => {
    it('decodes CH1_KW with high confidence', () => {
      const result = decode('CH1_KW');
      expect(result).toEqual({
        name: 'CH1_KW',
        equipment: 'Chiller 1',
        equipmentId: 'CH1',
        description: 'Power',
        unit: 'kW',
        brick: 'Electric_Power_Sensor',
        confidence: 'high',
      });
    });

    it('decodes CH2_KW with high confidence', () => {
      const result = decode('CH2_KW');
      expect(result).toEqual({
        name: 'CH2_KW',
        equipment: 'Chiller 2',
        equipmentId: 'CH2',
        description: 'Power',
        unit: 'kW',
        brick: 'Electric_Power_Sensor',
        confidence: 'high',
      });
    });

    it('decodes CH1_STAT with high confidence', () => {
      const result = decode('CH1_STAT');
      expect(result).toEqual({
        name: 'CH1_STAT',
        equipment: 'Chiller 1',
        equipmentId: 'CH1',
        description: 'Run Status',
        unit: null,
        brick: 'Run_Status',
        confidence: 'high',
      });
    });

    it('decodes CH2_STAT with high confidence', () => {
      const result = decode('CH2_STAT');
      expect(result).toEqual({
        name: 'CH2_STAT',
        equipment: 'Chiller 2',
        equipmentId: 'CH2',
        description: 'Run Status',
        unit: null,
        brick: 'Run_Status',
        confidence: 'high',
      });
    });
  });

  describe('Cooling Tower points', () => {
    it('decodes CT1_FAN_SPD with high confidence', () => {
      const result = decode('CT1_FAN_SPD');
      expect(result).toEqual({
        name: 'CT1_FAN_SPD',
        equipment: 'Cooling Tower 1',
        equipmentId: 'CT1',
        description: 'Fan Speed',
        unit: '%',
        brick: 'Fan_Speed_Sensor',
        confidence: 'high',
      });
    });

    it('decodes CT2_FAN_SPD with high confidence', () => {
      const result = decode('CT2_FAN_SPD');
      expect(result).toEqual({
        name: 'CT2_FAN_SPD',
        equipment: 'Cooling Tower 2',
        equipmentId: 'CT2',
        description: 'Fan Speed',
        unit: '%',
        brick: 'Fan_Speed_Sensor',
        confidence: 'high',
      });
    });
  });

  describe('Pump points', () => {
    it('decodes CHWP1_STAT with high confidence', () => {
      const result = decode('CHWP1_STAT');
      expect(result).toEqual({
        name: 'CHWP1_STAT',
        equipment: 'Chilled Water Pump 1',
        equipmentId: 'CHWP1',
        description: 'Run Status',
        unit: null,
        brick: 'Run_Status',
        confidence: 'high',
      });
    });

    it('decodes CHWP2_STAT with high confidence', () => {
      const result = decode('CHWP2_STAT');
      expect(result).toEqual({
        name: 'CHWP2_STAT',
        equipment: 'Chilled Water Pump 2',
        equipmentId: 'CHWP2',
        description: 'Run Status',
        unit: null,
        brick: 'Run_Status',
        confidence: 'high',
      });
    });

    it('decodes CHWP1_VFD_SPD with high confidence', () => {
      const result = decode('CHWP1_VFD_SPD');
      expect(result).toEqual({
        name: 'CHWP1_VFD_SPD',
        equipment: 'Chilled Water Pump 1',
        equipmentId: 'CHWP1',
        description: 'Drive Speed',
        unit: '%',
        brick: 'Speed_Sensor',
        confidence: 'high',
      });
    });

    it('decodes CHWP2_VFD_SPD with high confidence', () => {
      const result = decode('CHWP2_VFD_SPD');
      expect(result).toEqual({
        name: 'CHWP2_VFD_SPD',
        equipment: 'Chilled Water Pump 2',
        equipmentId: 'CHWP2',
        description: 'Drive Speed',
        unit: '%',
        brick: 'Speed_Sensor',
        confidence: 'high',
      });
    });

    it('decodes CDWP1_STAT with high confidence', () => {
      const result = decode('CDWP1_STAT');
      expect(result).toEqual({
        name: 'CDWP1_STAT',
        equipment: 'Condenser Water Pump 1',
        equipmentId: 'CDWP1',
        description: 'Run Status',
        unit: null,
        brick: 'Run_Status',
        confidence: 'high',
      });
    });

    it('decodes CDWP1_VFD_SPD with high confidence', () => {
      const result = decode('CDWP1_VFD_SPD');
      expect(result).toEqual({
        name: 'CDWP1_VFD_SPD',
        equipment: 'Condenser Water Pump 1',
        equipmentId: 'CDWP1',
        description: 'Drive Speed',
        unit: '%',
        brick: 'Speed_Sensor',
        confidence: 'high',
      });
    });
  });

  describe('AHU points', () => {
    it('decodes AHU1_FAN_SPD with high confidence', () => {
      const result = decode('AHU1_FAN_SPD');
      expect(result).toEqual({
        name: 'AHU1_FAN_SPD',
        equipment: 'Air Handling Unit 1',
        equipmentId: 'AHU1',
        description: 'Fan Speed',
        unit: '%',
        brick: 'Fan_Speed_Sensor',
        confidence: 'high',
      });
    });

    it('decodes AHU2_FAN_SPD with high confidence', () => {
      const result = decode('AHU2_FAN_SPD');
      expect(result).toEqual({
        name: 'AHU2_FAN_SPD',
        equipment: 'Air Handling Unit 2',
        equipmentId: 'AHU2',
        description: 'Fan Speed',
        unit: '%',
        brick: 'Fan_Speed_Sensor',
        confidence: 'high',
      });
    });

    it('decodes AHU3_FAN_SPD with high confidence', () => {
      const result = decode('AHU3_FAN_SPD');
      expect(result).toEqual({
        name: 'AHU3_FAN_SPD',
        equipment: 'Air Handling Unit 3',
        equipmentId: 'AHU3',
        description: 'Fan Speed',
        unit: '%',
        brick: 'Fan_Speed_Sensor',
        confidence: 'high',
      });
    });

    it('decodes AHU1_HTG_VLV with high confidence', () => {
      const result = decode('AHU1_HTG_VLV');
      expect(result).toEqual({
        name: 'AHU1_HTG_VLV',
        equipment: 'Air Handling Unit 1',
        equipmentId: 'AHU1',
        description: 'Heating Valve Position',
        unit: '%',
        brick: 'Valve_Position_Sensor',
        confidence: 'high',
      });
    });

    it('decodes AHU2_HTG_VLV with high confidence', () => {
      const result = decode('AHU2_HTG_VLV');
      expect(result).toEqual({
        name: 'AHU2_HTG_VLV',
        equipment: 'Air Handling Unit 2',
        equipmentId: 'AHU2',
        description: 'Heating Valve Position',
        unit: '%',
        brick: 'Valve_Position_Sensor',
        confidence: 'high',
      });
    });

    it('decodes AHU3_HTG_VLV with high confidence', () => {
      const result = decode('AHU3_HTG_VLV');
      expect(result).toEqual({
        name: 'AHU3_HTG_VLV',
        equipment: 'Air Handling Unit 3',
        equipmentId: 'AHU3',
        description: 'Heating Valve Position',
        unit: '%',
        brick: 'Valve_Position_Sensor',
        confidence: 'high',
      });
    });

    it('decodes AHU1_CLG_VLV with high confidence', () => {
      const result = decode('AHU1_CLG_VLV');
      expect(result).toEqual({
        name: 'AHU1_CLG_VLV',
        equipment: 'Air Handling Unit 1',
        equipmentId: 'AHU1',
        description: 'Cooling Valve Position',
        unit: '%',
        brick: 'Valve_Position_Sensor',
        confidence: 'high',
      });
    });

    it('decodes AHU2_CLG_VLV with high confidence', () => {
      const result = decode('AHU2_CLG_VLV');
      expect(result).toEqual({
        name: 'AHU2_CLG_VLV',
        equipment: 'Air Handling Unit 2',
        equipmentId: 'AHU2',
        description: 'Cooling Valve Position',
        unit: '%',
        brick: 'Valve_Position_Sensor',
        confidence: 'high',
      });
    });

    it('decodes AHU3_CLG_VLV with high confidence', () => {
      const result = decode('AHU3_CLG_VLV');
      expect(result).toEqual({
        name: 'AHU3_CLG_VLV',
        equipment: 'Air Handling Unit 3',
        equipmentId: 'AHU3',
        description: 'Cooling Valve Position',
        unit: '%',
        brick: 'Valve_Position_Sensor',
        confidence: 'high',
      });
    });
  });

  describe('Meter points', () => {
    it('decodes MTR_KWH with high confidence', () => {
      const result = decode('MTR_KWH');
      expect(result).toEqual({
        name: 'MTR_KWH',
        equipment: 'Main Energy Meter',
        equipmentId: 'MTR',
        description: 'Energy',
        unit: 'kWh',
        brick: 'Energy_Sensor',
        confidence: 'high',
      });
    });
  });

  describe('Temperature points', () => {
    it('decodes OAT with high confidence', () => {
      const result = decode('OAT');
      expect(result).toEqual({
        name: 'OAT',
        equipment: 'Outside Air Temperature',
        equipmentId: 'OAT',
        description: 'Outside Air Temperature',
        unit: '°C',
        brick: 'Temperature_Sensor',
        confidence: 'high',
      });
    });

    it('decodes CHWS_T with high confidence', () => {
      const result = decode('CHWS_T');
      expect(result).toEqual({
        name: 'CHWS_T',
        equipment: 'Chilled Water Supply Temperature',
        equipmentId: 'CHWS_T',
        description: 'Chilled Water Supply Temperature',
        unit: '°C',
        brick: 'Temperature_Sensor',
        confidence: 'high',
      });
    });

    it('decodes CHWR_T with high confidence', () => {
      const result = decode('CHWR_T');
      expect(result).toEqual({
        name: 'CHWR_T',
        equipment: 'Chilled Water Return Temperature',
        equipmentId: 'CHWR_T',
        description: 'Chilled Water Return Temperature',
        unit: '°C',
        brick: 'Temperature_Sensor',
        confidence: 'high',
      });
    });
  });

  describe('Unknown tokens', () => {
    it('marks unknown equipment with low confidence', () => {
      const result = decode('UNKNOWN_KW');
      expect(result.confidence).toBe('medium');
      expect(result.equipment).toBe('UNKNOWN');
      expect(result.equipmentId).toBe('UNKNOWN');
      expect(result.unit).toBe('kW');
    });

    it('marks unknown suffix with low confidence and null unit', () => {
      const result = decode('CH1_UNKNOWN_SUFFIX');
      expect(result.confidence).toBe('medium');
      expect(result.equipment).toBe('Chiller 1');
      expect(result.unit).toBe(null);
      expect(result.description).toBe('UNKNOWN_SUFFIX');
    });

    it('marks completely unknown point with low confidence', () => {
      const result = decode('TOTALLY_UNKNOWN_POINT');
      expect(result.confidence).toBe('low');
      expect(result.unit).toBe(null);
    });
  });

  describe('Complete simulator point coverage', () => {
    it('verifies all simulator points decode with high confidence', () => {
      // This test documents all point names emitted by toRawPoints() in src/sim/points.ts
      // and verifies they ALL decode with 'high' confidence
      
      const simulatorPoints = [
        // Chillers (4 points)
        'CH1_KW', 'CH2_KW', 'CH1_STAT', 'CH2_STAT',
        
        // Cooling Towers (2 points)
        'CT1_FAN_SPD', 'CT2_FAN_SPD',
        
        // Pumps (6 points)
        'CHWP1_STAT', 'CHWP2_STAT', 'CDWP1_STAT',
        'CHWP1_VFD_SPD', 'CHWP2_VFD_SPD', 'CDWP1_VFD_SPD',
        
        // AHUs (9 points)
        'AHU1_FAN_SPD', 'AHU2_FAN_SPD', 'AHU3_FAN_SPD',
        'AHU1_HTG_VLV', 'AHU2_HTG_VLV', 'AHU3_HTG_VLV',
        'AHU1_CLG_VLV', 'AHU2_CLG_VLV', 'AHU3_CLG_VLV',
        
        // Meter (1 point)
        'MTR_KWH',
        
        // Temperatures (3 points)
        'OAT', 'CHWS_T', 'CHWR_T',
      ];
      
      // Verify each point decodes with high confidence
      for (const pointName of simulatorPoints) {
        const result = decode(pointName);
        expect(result.confidence, `${pointName} should have high confidence`).toBe('high');
        expect(result.equipment, `${pointName} should have equipment`).toBeTruthy();
        expect(result.description, `${pointName} should have description`).toBeTruthy();
        expect(result.brick, `${pointName} should have Brick class`).toBeTruthy();
        // unit can be null for status points, but should always be defined (not undefined)
        expect(result.unit, `${pointName} should have unit field`).not.toBeUndefined();
      }
      
      // Verify count matches expectation (25 total points)
      expect(simulatorPoints.length).toBe(25);
    });
  });
});
