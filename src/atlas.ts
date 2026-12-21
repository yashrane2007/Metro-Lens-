// Approximate atlas coordinates. Corridor order describes connectivity, not track geometry or timetables.
export type LineId = "aqua" | "purple";
export interface Station {
  id: string;
  name: string;
  lat: number;
  lng: number;
  lines: LineId[];
  aliases: string[];
}
export interface Place {
  id: string;
  name: string;
  lat: number;
  lng: number;
  category: string;
  area: string;
  stationId: string;
  description: string;
  photo: string;
  source: string;
}
export interface TransitLine {
  id: LineId;
  name: string;
  color: string;
  stationIds: string[];
  source: string;
}
export const defaultOriginId = "deccan-gymkhana";
export const metroSource =
  "https://www.punemetrorail.org/projectprofile.aspx?lang=en-US";
type StationRow = [string, string, number, number, string[]?];
const aqua: StationRow[] = [
  ["vanaz", "Vanaz", 18.5071, 73.8053],
  ["anand-nagar", "Anand Nagar", 18.5096, 73.8141],
  ["ideal-colony", "Paud Phata", 18.5091, 73.8221, ["Ideal Colony"]],
  ["nal-stop", "SNDT College", 18.5073, 73.8287, ["Nal Stop"]],
  ["garware-college", "Garware College", 18.512, 73.838],
  ["deccan-gymkhana", "Deccan Gymkhana", 18.5163, 73.8445],
  [
    "sambhaji-udyan",
    "Chhatrapati Sambhaji Udyan",
    18.5201,
    73.8476,
    ["Sambhaji Park"],
  ],
  ["pmc", "PMC", 18.5227, 73.8535, ["Pune Municipal Corporation"]],
  ["district-court", "District Court", 18.5269, 73.858, ["Civil Court"]],
  ["mangalwar-peth", "RTO Pune", 18.53, 73.8652, ["Mangalwar Peth"]],
  [
    "pune-railway-station",
    "Pune Railway Station",
    18.5297,
    73.8726,
    ["Pune Junction"],
  ],
  ["ruby-hall-clinic", "Ruby Hall Clinic", 18.5326, 73.8778],
  ["bund-garden", "Bund Garden", 18.5402, 73.8832],
  ["yerawada", "Yerawada", 18.5453, 73.8865, ["Yerwada"]],
  ["kalyani-nagar", "Kalyani Nagar", 18.5444, 73.9057],
  ["ramwadi", "Ramwadi", 18.557, 73.9086],
];
const purple: StationRow[] = [
  [
    "pcmc",
    "PCMC",
    18.6294,
    73.8033,
    ["Pimpri Chinchwad Municipal Corporation", "PCMC Bhavan"],
  ],
  ["sant-tukaram-nagar", "Sant Tukaram Nagar", 18.6146, 73.8158],
  ["nashik-phata", "Bhosari (Nashik Phata)", 18.6094, 73.8201],
  ["kasarwadi", "Kasarwadi", 18.5997, 73.8273],
  ["phugewadi", "Phugewadi", 18.5912, 73.8312],
  ["dapodi", "Dapodi", 18.5838, 73.8338],
  ["bopodi", "Bopodi", 18.5697, 73.8381],
  ["khadki", "Khadki", 18.5623, 73.8421],
  ["shivajinagar", "Shivaji Nagar", 18.5327, 73.8496, ["Shivajinagar"]],
  ["district-court", "District Court", 18.5269, 73.858, ["Civil Court"]],
  ["kasba-peth", "Kasba Peth", 18.5212, 73.8595, ["Budhwar Peth"]],
  ["mandai", "Mahatma Phule Mandai", 18.513, 73.8569, ["Mandai"]],
  ["swargate", "Swargate", 18.4996, 73.8578],
];
export const lines: TransitLine[] = [
  {
    id: "aqua",
    name: "Aqua Line",
    color: "#149baa",
    stationIds: aqua.map((r) => r[0]),
    source: metroSource,
  },
  {
    id: "purple",
    name: "Purple Line",
    color: "#8858b5",
    stationIds: purple.map((r) => r[0]),
    source: metroSource,
  },
];
const index = new Map<string, Station>();
for (const [lineId, rows] of [
  ["aqua", aqua],
  ["purple", purple],
] as const) {
  for (const [id, name, lat, lng, aliases = []] of rows) {
    const station = index.get(id);
    if (station) station.lines.push(lineId);
    else index.set(id, { id, name, lat, lng, aliases, lines: [lineId] });
  }
}
export const stations: Station[] = [...index.values()];
export const places: Place[] = [
  {
    id: "shaniwar-wada",
    name: "Shaniwar Wada",
    lat: 18.5191,
    lng: 73.8555,
    category: "Heritage",
    area: "Shaniwar Peth",
    stationId: "kasba-peth",
    description:
      "Enter through Delhi Darwaja to explore the fortified grounds of the Peshwas’ former seat in Pune.",
    photo: "/photos/shaniwar-wada.webp",
    source: "https://pune.gov.in/en/tourist-place/shaniwarwada/",
  },
  {
    id: "aga-khan-palace",
    name: "Aga Khan Palace",
    lat: 18.5526,
    lng: 73.9016,
    category: "Museum",
    area: "Yerawada",
    stationId: "kalyani-nagar",
    description:
      "Explore the lawns and arched galleries of the palace where Mahatma and Kasturba Gandhi were detained during the Quit India Movement.",
    photo: "/photos/aga-khan-palace.webp",
    source: "https://pune.gov.in/en/tourist-place/aagakhan-palace/",
  },
  {
    id: "saras-baug",
    name: "Saras Baug",
    lat: 18.5009,
    lng: 73.8529,
    category: "Park",
    area: "Swargate",
    stationId: "swargate",
    description:
      "Follow garden paths around the water to the Ganesh temple on a small hillock beside Peshwe Park.",
    photo: "/photos/saras-baug.webp",
    source: "https://pune.gov.in/en/tourist-place/sarasbaug-peshve-park/",
  },
  {
    id: "pataleshwar",
    name: "Pataleshwar Cave Temple",
    lat: 18.527,
    lng: 73.8498,
    category: "Heritage",
    area: "Shivajinagar",
    stationId: "shivajinagar",
    description:
      "Step off Jangali Maharaj Road into an ancient rock-cut shrine dedicated to Shiva.",
    photo: "/photos/pataleshwar.webp",
    source: "https://puneheritage.defindia.org/pataleshar-cave-temple/",
  },
];
