---
inclusion: always
---
# Product: Ghost in the Plant Room

## One line
Bring "dead" 1990s building-automation controllers back to life: decode their cryptic points, show the plant live, answer plain-English questions, and catch the energy waste they hide.

## Hackathon
Kiroween 2026, **Resurrection** category: revive obsolete technology with modern approaches. Deadline: Dec 4, 2026, 2:00 PM PT.

## The dead technology
Most office buildings, malls and hospitals still run chillers, cooling towers and air-handling units on Modbus RTU / BACnet MS/TP controllers installed 15–30 years ago. Their data hides behind cryptic point names (`CH2_KW`, `AHU1_SAT`, `CT1_VFD_SPD`, `CHWS_T`), so facility teams cannot see waste such as a cooling-tower fan at 100% at 2 AM.

## Users
- Facility managers and chief engineers of commercial buildings
- Energy / ESG teams who must report consumption
- Real-estate owners who pay the electricity bill

## The core flow (must work end to end in the demo)
1. **Summon**: connect to a legacy controller (built-in simulated plant, so anyone can try it online).
2. **Decode**: every cryptic point becomes plain language + unit + equipment ("CH2_KW → Chiller 2 power, kW").
3. **Séance dashboard**: live view of the plant, haunted-house theme but readable and professional.
4. **Ask the Ghost**: plain-English questions answered from live data ("Why is chiller 2 using more power?").
5. **Haunting alerts**: rule-based waste detection with ₹ per night/month estimate and the fix.

## Tone
Spooky theme in visuals and copy (séance, spirits, haunting), but every number and explanation must be correct and useful to a real chief engineer. Theme never hides information.

## Non-goals for the hackathon
- No real network access to field devices from the hosted demo (simulator only; a real Modbus/BACnet bridge is roadmap).
- No user accounts, no backend server. Everything runs in the browser.
