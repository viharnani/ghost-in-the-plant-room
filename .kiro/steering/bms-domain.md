---
inclusion: fileMatch
fileMatchPattern: "src/{sim,decoder,rules,ghost}/**"
---
# BMS domain knowledge (use this, do not invent HVAC facts)

## Equipment in the simulated plant (a typical 2-chiller office building, ~40,000 m²)
| Tag prefix | Equipment | Typical points |
|---|---|---|
| CH1, CH2 | Water-cooled centrifugal chillers, ~350 TR each | `_KW` power, `_STS` run status (0/1), `_LOAD` % load, `CHWS_T`/`CHWR_T` supply/return °C, `_ALM` alarm |
| CT1, CT2 | Cooling towers | `_VFD_SPD` fan speed %, `_STS`, `CWS_T`/`CWR_T` condenser water °C |
| CHWP1, CHWP2 | Chilled water pumps | `_STS`, `_VFD_SPD` % |
| AHU1..AHU3 | Air handling units | `_SAT` supply air temp °C, `_RAT` return air temp °C, `_CHW_VLV` chilled water valve %, `_HTG_VLV` heating valve %, `_FAN_SPD` %, `_OCC` occupancy mode (0/1) |
| EM_MAIN | Main energy meter | `_KW` total kW, `_KWH` cumulative kWh |
| OAT | Outside air temperature °C | |

## Normal behaviour
- Occupied hours 08:00–20:00 Mon–Sat. Unoccupied: chillers mostly off, AHU fans low or off.
- Chilled water supply setpoint 7 °C (healthy range 6–8 °C); return 12 °C (ΔT ≈ 5 °C).
- Chiller efficiency ~0.6–0.75 kW/TR at good load. Chiller kW ≈ load% × 350 TR × kW/TR / 100.
- Cooling tower fan speed tracks condenser load; at night with chillers off it should be ~0%.
- AHU supply air ~13 °C when cooling.

## Waste patterns the rules must catch (each with a fix and ₹ estimate)
1. **Night-time cooling tower fan**: CT fan > 30% while both chillers off (between 22:00–06:00). Waste ≈ fan kW (~15 kW at 100%, cube law) × hours.
2. **Simultaneous heating and cooling**: AHU `_CHW_VLV` > 20% and `_HTG_VLV` > 20% at the same time.
3. **Low chilled-water ΔT** ("low delta-T syndrome"): CHWR_T − CHWS_T < 3 °C while chiller running → pumps and chillers overwork.
4. **Chiller short-cycling**: a chiller starts more than 4 times in 1 hour.
5. **Setpoint drift**: CHWS_T below 6 °C for > 30 min (overcooling; each 1 °C lower ≈ 2–3% more chiller energy).
6. **After-hours AHU**: AHU fan > 40% during unoccupied hours with `_OCC` = 0.

## Cryptic name decoding rules
- Split on `_`. First token = equipment (e.g. `CH2` → Chiller 2, `AHU1` → Air Handling Unit 1, `CT1` → Cooling Tower 1, `CHWP1` → Chilled Water Pump 1, `EM_MAIN` → Main Energy Meter).
- Known suffix dictionary (extend as needed): KW power (kW), KWH energy (kWh), STS run status, ALM alarm, LOAD load (%), SAT supply air temperature (°C), RAT return air temperature (°C), CHWS_T chilled water supply temperature (°C), CHWR_T chilled water return temperature (°C), CWS_T condenser water supply temp, CWR_T condenser water return temp, VFD_SPD drive speed (%), FAN_SPD fan speed (%), CHW_VLV chilled-water valve position (%), HTG_VLV heating valve position (%), OCC occupancy mode, OAT outside air temperature.
- Also emit a Brick-style class (e.g. `Supply_Air_Temperature_Sensor`, `Chilled_Water_Supply_Temperature_Sensor`, `Electric_Power_Sensor`).
- Unknown tokens: keep the raw token, mark confidence low, never guess a unit.
