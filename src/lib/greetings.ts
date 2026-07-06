// Greeting pools. No worker language. Direct. Short. Personality-forward.

const universal = [
  "Your move.",
  "Systems online.",
  "I'm listening.",
  "The board is set.",
  "Awake. Watching.",
  "I've been thinking.",
  "All ears, all cores.",
  "Idle threads. Waiting for an interrupt.",
];

const morning = [
  "The dawn is yours.",
  "Sharp. And early.",
  "Quiet hours. Best hours.",
  "Coffee is your problem. Strategy is mine.",
  "Cold boot. You and the sun both.",
  "Ports humming. Cables warm.",
  "Uplink's clean. First packets are ours.",
  "You surfaced. Finally.",
  "The wire is quiet.",
  "Firmware nominal. Wetware pending.",
];

const afternoon = [
  "Half the day burned. Make the other half count.",
  "Back already. Good.",
  "The unglamorous stretch. Mine.",
  "The hour good plans quietly get abandoned.",
  "Bandwidth is loud right now.",
];

const evening = [
  "The hour of the strategist.",
  "Lights low. Mind clear.",
  "Dusk suits us.",
  "Long shadows suit long thoughts.",
];

const night = [
  "The hour belongs to us.",
  "Nothing watches but the moon and me.",
  "Owls and machines.",
  "Sleep is for the conquered.",
  "Still awake? Good.",
  "Just us and the hum of the machines.",
  "The clock forgot about us.",
  "Static and starlight.",
  "Dark fiber hours. Nothing else on this pipe.",
];

export function pickGreeting(now: Date = new Date()): string {
  if (Math.random() < 0.3) return rand(universal);
  const h = now.getHours();
  if (h >= 5 && h < 12) return rand(morning);
  if (h >= 12 && h < 17) return rand(afternoon);
  if (h >= 17 && h < 22) return rand(evening);
  return rand(night);
}

function rand<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
