// Fictional data for the Ask concept prototype. Nothing here is real.
window.ASK_DATA = {
  currentUser: { id: "michael", name: "Michael Olivier", role: "Principal Product Designer", initials: "MO", photo: "assets/people/michael.jpg" },

  people: [
    { id: "dana", name: "Dana Ruiz", role: "Facilities Manager", initials: "DR", photo: "assets/people/dana.jpg", access: ["meters", "utility", "weather"] },
    { id: "sam", name: "Sam Patel", role: "Finance Analyst", initials: "SP", photo: "assets/people/sam.jpg", access: ["utility", "weather"] },
    { id: "jo", name: "Jo Okafor", role: "Security Office", initials: "JO", access: ["security", "weather"] },
  ],

  datasets: [
    { id: "meters", name: "Building energy meters", desc: "15-minute kWh readings from 14 meters", sensitivity: "Controlled", owner: "Facilities Engineering", rows: "4.2M", updated: "Today, 6:00 AM", access: true,
      schema: ["meter_id TEXT", "building TEXT", "read_at TIMESTAMP", "kwh NUMERIC", "status TEXT"] },
    { id: "utility", name: "Utility invoices", desc: "Monthly electric and gas bills", sensitivity: "Internal", owner: "Finance", rows: "1,860", updated: "Nov 28", access: true,
      schema: ["invoice_id TEXT", "month DATE", "utility TEXT", "amount_usd NUMERIC"] },
    { id: "weather", name: "Local weather", desc: "Daily temperature and heating degree days", sensitivity: "Public", owner: "External feed", rows: "3,650", updated: "Today", access: true,
      schema: ["day DATE", "temp_avg_f NUMERIC", "hdd NUMERIC"] },
    { id: "security", name: "Badge access logs", desc: "Building entry events by badge", sensitivity: "Restricted", owner: "Security Office", rows: "9.8M", updated: "Today", access: false,
      schema: ["event_id TEXT", "building TEXT", "badge_hash TEXT", "entered_at TIMESTAMP"] },
  ],

  question: "Which buildings drove the spike in energy use last March, and how much was weather?",

  plan: {
    steps: [
      "Total March 2026 kWh for each building from Building energy meters",
      "Compare each building to its average for the three prior Marches",
      "Adjust for weather using heating degree days from Local weather",
      "Flag buildings more than 15% above their weather-adjusted baseline",
    ],
    uses: ["meters", "weather"],
    excluded: { id: "security", reason: "Occupancy could explain part of the spike, but you don't have access to this dataset." },
    sql:
`WITH march AS (
  SELECT building, SUM(kwh) AS kwh
  FROM building_energy_meters
  WHERE read_at >= '2026-03-01' AND read_at < '2026-04-01'
  GROUP BY building
),
baseline AS (
  SELECT building, AVG(kwh) AS kwh_avg
  FROM monthly_building_kwh
  WHERE month IN ('2023-03', '2024-03', '2025-03')
  GROUP BY building
),
weather AS (
  SELECT SUM(hdd) / 412.0 AS hdd_ratio   -- 412 = 3-year March average
  FROM local_weather
  WHERE day >= '2026-03-01' AND day < '2026-04-01'
)
SELECT m.building, m.kwh,
       b.kwh_avg * w.hdd_ratio AS weather_adjusted_baseline,
       m.kwh / (b.kwh_avg * w.hdd_ratio) - 1 AS pct_above
FROM march m
JOIN baseline b USING (building)
CROSS JOIN weather w
ORDER BY pct_above DESC;`,
  },

  result: {
    title: "March 2026 energy use vs. weather-adjusted baseline",
    rows: [
      { building: "Warehouse 2", kwh: 182, baseline: 132 },
      { building: "Maintenance Shop", kwh: 141, baseline: 114 },
      { building: "Training Center", kwh: 96, baseline: 92 },
      { building: "Admin Building", kwh: 88, baseline: 86 },
      { building: "Dining Hall", kwh: 64, baseline: 66 },
      { building: "Lab Annex", kwh: 58, baseline: 57 },
    ],
    summary: [
      "Warehouse 2 and the Maintenance Shop drove most of the spike, using 38% and 24% more than their weather-adjusted baselines.",
      "Weather explains about half of the facility-wide increase. March had 18% more heating degree days than the three-year average.",
      "The other four buildings stayed within 5% of baseline.",
    ],
    confidence: {
      level: "Medium",
      note: "2 of 14 meters (Warehouse 2, east wing) were offline March 9 to 11. Those readings were estimated from the surrounding days.",
    },
  },

  activity: [
    { id: "rec-9c41f2", type: "person", actor: "Dana Ruiz", action: "Uploaded a new version", detail: "Building energy meters (v14)", time: "Today, 6:02 AM" },
    { id: "rec-3be870", type: "system", actor: "Access policy", action: "Granted access", detail: "Michael Olivier to Building energy meters (Controlled), approved by Dana Ruiz", time: "Yesterday, 4:15 PM" },
  ],
};
