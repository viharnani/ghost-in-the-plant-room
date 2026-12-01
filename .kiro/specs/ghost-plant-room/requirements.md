# Requirements: Ghost in the Plant Room

## Introduction
A browser app that "summons" a legacy building-automation controller (simulated Modbus/BACnet plant), decodes its cryptic point names, shows the plant live on a séance-themed dashboard, answers plain-English questions, and raises "haunting" alerts for energy waste with a rupee estimate and a fix.

## Requirement 1: Summon a legacy controller
**User story:** As a facility manager, I want to connect to my building's old controller in one click, so that I can see its data without a vendor visit.

### Acceptance criteria
1. WHEN the user opens the app THE SYSTEM SHALL show a "Summon the controller" screen listing the built-in simulated plant ("Tower B, 1998 Modbus RTU panel").
2. WHEN the user clicks Summon THE SYSTEM SHALL start the deterministic plant simulator and show a "points discovered" scan animation listing every raw point name (e.g. `CH2_KW`).
3. WHILE summoned THE SYSTEM SHALL advance simulated time at a selectable speed (1×, 60×, 600×) and update all points.
4. THE SYSTEM SHALL let the user jump to "Tonight 02:00" and "Tomorrow 14:00" so that night-time and peak behaviour can be demonstrated instantly.

## Requirement 2: Decode cryptic points
**User story:** As a new engineer, I want each cryptic point explained, so that I understand the plant without the original documentation.

### Acceptance criteria
1. WHEN points are discovered THE SYSTEM SHALL decode every point name into: equipment name, measurement description, unit, Brick-style class, and confidence (high/medium/low).
2. IF a token is unknown THEN THE SYSTEM SHALL keep the raw token, mark confidence low, and SHALL NOT invent a unit.
3. THE SYSTEM SHALL show a "Rosetta" table of raw name → decoded meaning with live value, filterable by equipment.
4. THE decoder SHALL be deterministic: the same name always decodes to the same result.

## Requirement 3: Séance dashboard
**User story:** As a chief engineer, I want a live view of chillers, towers, pumps and AHUs, so that I can see what is running right now.

### Acceptance criteria
1. WHILE summoned THE SYSTEM SHALL show one card per equipment with its key decoded values, status (running/off/alarm) and a sparkline of the last 60 samples.
2. THE SYSTEM SHALL show plant totals: total kW, today's kWh, today's cost in INR, outside air temperature, and plant efficiency (kW/TR) when chillers run.
3. THE SYSTEM SHALL indicate status with both colour and text/icon.
4. THE layout SHALL work on a 1280×720 laptop screen and on a 390 px wide phone.

## Requirement 4: Haunting alerts (energy waste)
**User story:** As an energy manager, I want to be told what is wasting money and how to fix it, so that I can act today.

### Acceptance criteria
1. WHEN any waste rule in the BMS steering file is satisfied THE SYSTEM SHALL raise an alert with: title, affected equipment, evidence (the decoded values that triggered it), estimated waste in kWh and INR per night or per month, and a recommended fix.
2. WHEN the condition clears THE SYSTEM SHALL mark the alert resolved and keep it in history.
3. THE simulator SHALL contain injectable faults so that each rule can be demonstrated: night cooling-tower fan, simultaneous heating/cooling on AHU2, low ΔT, chiller short-cycling, setpoint drift, after-hours AHU.
4. THE SYSTEM SHALL let the user toggle each injected fault on/off from a "Haunt the plant" panel.

## Requirement 5: Ask the Ghost
**User story:** As a facility manager, I want to ask questions in plain English, so that I don't need to read trends.

### Acceptance criteria
1. WHEN the user asks a question THE SYSTEM SHALL answer from live data using a rule-based intent engine for at least: "what is running", "why is <equipment> using more power", "how much are we wasting", "what does <point> mean", "what is the chilled water temperature", "is anything wrong".
2. Each answer SHALL cite the decoded points and values it used.
3. IF no rule matches AND a Gemini key is set THEN THE SYSTEM SHALL send the question plus a compact plant snapshot to Gemini and show the answer labelled "AI".
4. IF no rule matches AND no key is set THEN THE SYSTEM SHALL show suggested questions and the note "AI key not set".
5. THE SYSTEM SHALL offer 4 suggested questions as clickable chips.

## Requirement 6: Delivery
1. THE app SHALL build with `npm run build` and deploy to GitHub Pages via GitHub Actions.
2. THE app SHALL run with no API key and no backend.
3. `npm test` SHALL run unit and property-based tests (fast-check) for simulator, decoder, rules and ghost engine.
4. THE README SHALL explain the Resurrection story, how to run, and how Kiro was used.
