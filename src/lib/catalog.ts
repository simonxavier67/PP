import type {
  ClubCatalogItem,
  F1DriverCatalogItem,
  F1TeamCatalogItem,
  UserPreferences,
} from "./types";

export const MAX_CLUBS = 5;
export const MAX_F1_TEAMS = 3;
export const MAX_F1_DRIVERS = 2;

export const CLUB_CATALOG: ClubCatalogItem[] = [
  // Premier League (eng.1)
  { id: "ars", name: "Arsenal", short: "ARS", leagueId: "pl", leagueLabel: "Premier League", espnLeague: "eng.1", espnTeamId: "359", accent: "#EF0107", keywords: ["arsenal", "gunners", "emirates"] },
  { id: "avl", name: "Aston Villa", short: "AVL", leagueId: "pl", leagueLabel: "Premier League", espnLeague: "eng.1", espnTeamId: "362", accent: "#670E36", keywords: ["aston villa", "villa park"] },
  { id: "bou", name: "AFC Bournemouth", short: "BOU", leagueId: "pl", leagueLabel: "Premier League", espnLeague: "eng.1", espnTeamId: "349", accent: "#DA291C", keywords: ["bournemouth", "cherries"] },
  { id: "bha", name: "Brighton & Hove Albion", short: "BHA", leagueId: "pl", leagueLabel: "Premier League", espnLeague: "eng.1", espnTeamId: "331", accent: "#0057B8", keywords: ["brighton", "seagulls"] },
  { id: "che", name: "Chelsea", short: "CHE", leagueId: "pl", leagueLabel: "Premier League", espnLeague: "eng.1", espnTeamId: "363", accent: "#034694", keywords: ["chelsea", "stamford bridge"] },
  { id: "lee", name: "Leeds United", short: "LEE", leagueId: "pl", leagueLabel: "Premier League", espnLeague: "eng.1", espnTeamId: "357", accent: "#1D428A", keywords: ["leeds", "elland road"] },
  { id: "lfc", name: "Liverpool FC", short: "LFC", leagueId: "pl", leagueLabel: "Premier League", espnLeague: "eng.1", espnTeamId: "364", accent: "#C8102E", keywords: ["liverpool", "anfield", "lfc"] },
  { id: "mci", name: "Manchester City", short: "MCI", leagueId: "pl", leagueLabel: "Premier League", espnLeague: "eng.1", espnTeamId: "382", accent: "#38BDF8", keywords: ["manchester city", "man city", "etihad", "haaland"] },
  { id: "mun", name: "Manchester United", short: "MUN", leagueId: "pl", leagueLabel: "Premier League", espnLeague: "eng.1", espnTeamId: "360", accent: "#DA291C", keywords: ["manchester united", "man utd", "old trafford"] },
  { id: "new", name: "Newcastle United", short: "NEW", leagueId: "pl", leagueLabel: "Premier League", espnLeague: "eng.1", espnTeamId: "361", accent: "#334155", keywords: ["newcastle", "magpies", "st james"] },
  { id: "tot", name: "Tottenham Hotspur", short: "TOT", leagueId: "pl", leagueLabel: "Premier League", espnLeague: "eng.1", espnTeamId: "367", accent: "#132257", keywords: ["tottenham", "spurs"] },

  // La Liga (esp.1)
  { id: "ath", name: "Athletic Club", short: "ATH", leagueId: "laliga", leagueLabel: "La Liga", espnLeague: "esp.1", espnTeamId: "93", accent: "#EE2523", keywords: ["athletic club", "athletic bilbao", "san mames"] },
  { id: "atm", name: "Atlético Madrid", short: "ATM", leagueId: "laliga", leagueLabel: "La Liga", espnLeague: "esp.1", espnTeamId: "1068", accent: "#CB3524", keywords: ["atletico", "atlético", "simeone"] },
  { id: "fcb", name: "FC Barcelona", short: "FCB", leagueId: "laliga", leagueLabel: "La Liga", espnLeague: "esp.1", espnTeamId: "83", accent: "#1D4ED8", keywords: ["barcelona", "barca", "barça", "camp nou", "yamal", "raphinha"] },
  { id: "bet", name: "Real Betis", short: "BET", leagueId: "laliga", leagueLabel: "La Liga", espnLeague: "esp.1", espnTeamId: "244", accent: "#0BB363", keywords: ["real betis", "betis"] },
  { id: "rma", name: "Real Madrid", short: "RMA", leagueId: "laliga", leagueLabel: "La Liga", espnLeague: "esp.1", espnTeamId: "86", accent: "#D97706", keywords: ["real madrid", "bernabeu", "mbappe", "mbappé"] },
  { id: "rso", name: "Real Sociedad", short: "RSO", leagueId: "laliga", leagueLabel: "La Liga", espnLeague: "esp.1", espnTeamId: "89", accent: "#0067B1", keywords: ["real sociedad", "sociedad"] },
  { id: "sev", name: "Sevilla", short: "SEV", leagueId: "laliga", leagueLabel: "La Liga", espnLeague: "esp.1", espnTeamId: "243", accent: "#D40029", keywords: ["sevilla"] },
  { id: "vil", name: "Villarreal", short: "VIL", leagueId: "laliga", leagueLabel: "La Liga", espnLeague: "esp.1", espnTeamId: "102", accent: "#CA8A04", keywords: ["villarreal"] },

  // Bundesliga (ger.1)
  { id: "lev", name: "Bayer Leverkusen", short: "B04", leagueId: "bundesliga", leagueLabel: "Bundesliga", espnLeague: "ger.1", espnTeamId: "131", accent: "#E32221", keywords: ["leverkusen", "bayer 04"] },
  { id: "bayern", name: "Bayern Munich", short: "FCB-DE", leagueId: "bundesliga", leagueLabel: "Bundesliga", espnLeague: "ger.1", espnTeamId: "132", accent: "#DC052D", keywords: ["bayern", "munich", "allianz arena", "harry kane", "olise"] },
  { id: "bvb", name: "Borussia Dortmund", short: "BVB", leagueId: "bundesliga", leagueLabel: "Bundesliga", espnLeague: "ger.1", espnTeamId: "124", accent: "#CA8A04", keywords: ["dortmund", "bvb"] },
  { id: "sge", name: "Eintracht Frankfurt", short: "SGE", leagueId: "bundesliga", leagueLabel: "Bundesliga", espnLeague: "ger.1", espnTeamId: "125", accent: "#E1000F", keywords: ["frankfurt", "eintracht"] },
  { id: "rbl", name: "RB Leipzig", short: "RBL", leagueId: "bundesliga", leagueLabel: "Bundesliga", espnLeague: "ger.1", espnTeamId: "11420", accent: "#DD0741", keywords: ["leipzig", "rb leipzig"] },
  { id: "scf", name: "SC Freiburg", short: "SCF", leagueId: "bundesliga", leagueLabel: "Bundesliga", espnLeague: "ger.1", espnTeamId: "126", accent: "#B91C1C", keywords: ["freiburg"] },
  { id: "vfb", name: "VfB Stuttgart", short: "VFB", leagueId: "bundesliga", leagueLabel: "Bundesliga", espnLeague: "ger.1", espnTeamId: "134", accent: "#E32219", keywords: ["stuttgart"] },

  // Serie A (ita.1)
  { id: "acm", name: "AC Milan", short: "ACM", leagueId: "seriea", leagueLabel: "Serie A", espnLeague: "ita.1", espnTeamId: "103", accent: "#FB090B", keywords: ["ac milan", "rossoneri"] },
  { id: "rom", name: "AS Roma", short: "ROM", leagueId: "seriea", leagueLabel: "Serie A", espnLeague: "ita.1", espnTeamId: "104", accent: "#991B1B", keywords: ["as roma", "roma"] },
  { id: "ata", name: "Atalanta", short: "ATA", leagueId: "seriea", leagueLabel: "Serie A", espnLeague: "ita.1", espnTeamId: "105", accent: "#1E40AF", keywords: ["atalanta"] },
  { id: "com", name: "Como 1907", short: "COM", leagueId: "seriea", leagueLabel: "Serie A", espnLeague: "ita.1", espnTeamId: "2572", accent: "#0284C7", keywords: ["como"] },
  { id: "int", name: "Inter Milan", short: "INT", leagueId: "seriea", leagueLabel: "Serie A", espnLeague: "ita.1", espnTeamId: "110", accent: "#010E80", keywords: ["inter", "internazionale", "nerazzurri"] },
  { id: "juv", name: "Juventus", short: "JUV", leagueId: "seriea", leagueLabel: "Serie A", espnLeague: "ita.1", espnTeamId: "111", accent: "#1E293B", keywords: ["juventus", "juve"] },
  { id: "laz", name: "SS Lazio", short: "LAZ", leagueId: "seriea", leagueLabel: "Serie A", espnLeague: "ita.1", espnTeamId: "112", accent: "#38BDF8", keywords: ["lazio"] },
  { id: "nap", name: "Napoli", short: "NAP", leagueId: "seriea", leagueLabel: "Serie A", espnLeague: "ita.1", espnTeamId: "114", accent: "#007FFF", keywords: ["napoli"] },

  // Ligue 1 (fra.1)
  { id: "mon", name: "AS Monaco", short: "ASM", leagueId: "ligue1", leagueLabel: "Ligue 1", espnLeague: "fra.1", espnTeamId: "174", accent: "#E11D48", keywords: ["monaco"] },
  { id: "lil", name: "LOSC Lille", short: "LIL", leagueId: "ligue1", leagueLabel: "Ligue 1", espnLeague: "fra.1", espnTeamId: "166", accent: "#E11D48", keywords: ["lille"] },
  { id: "nic", name: "OGC Nice", short: "NIC", leagueId: "ligue1", leagueLabel: "Ligue 1", espnLeague: "fra.1", espnTeamId: "2502", accent: "#DC2626", keywords: ["ogc nice", "nice"] },
  { id: "lyo", name: "Olympique Lyonnais", short: "OL", leagueId: "ligue1", leagueLabel: "Ligue 1", espnLeague: "fra.1", espnTeamId: "167", accent: "#1D4ED8", keywords: ["lyon", "lyonnais"] },
  { id: "mar", name: "Olympique Marseille", short: "OM", leagueId: "ligue1", leagueLabel: "Ligue 1", espnLeague: "fra.1", espnTeamId: "176", accent: "#0EA5E9", keywords: ["marseille"] },
  { id: "pfc", name: "Paris FC", short: "PFC", leagueId: "ligue1", leagueLabel: "Ligue 1", espnLeague: "fra.1", espnTeamId: "6851", accent: "#1E3A8A", keywords: ["paris fc"] },
  { id: "psg", name: "Paris Saint-Germain", short: "PSG", leagueId: "ligue1", leagueLabel: "Ligue 1", espnLeague: "fra.1", espnTeamId: "160", accent: "#004170", keywords: ["psg", "paris saint-germain", "paris saint germain"] },
  { id: "bre", name: "Stade Brestois 29", short: "SB29", leagueId: "ligue1", leagueLabel: "Ligue 1", espnLeague: "fra.1", espnTeamId: "6997", accent: "#DC2626", keywords: ["brest", "brestois"] },
];

export const F1_TEAMS_CATALOG: F1TeamCatalogItem[] = [
  { name: "Mercedes", short: "MER", color: "#27F4D2", drivers: "Antonelli · Russell", keywords: ["mercedes", "silver arrows"] },
  { name: "Ferrari", short: "FER", color: "#E80020", drivers: "Hamilton · Leclerc", keywords: ["ferrari", "scuderia"] },
  { name: "Red Bull Racing", short: "RBR", color: "#3671C6", drivers: "Verstappen · Hadjar", keywords: ["red bull", "rbr"] },
  { name: "McLaren", short: "MCL", color: "#FF8000", drivers: "Norris · Piastri", keywords: ["mclaren", "papaya"] },
  { name: "Racing Bulls", short: "VCARB", color: "#6692FF", drivers: "Lawson · Lindblad", keywords: ["racing bulls", "vcarb"] },
  { name: "Alpine", short: "ALP", color: "#FF87BC", drivers: "Gasly · Colapinto", keywords: ["alpine"] },
  { name: "Haas F1 Team", short: "HAA", color: "#94A3B8", drivers: "Bearman · Ocon", keywords: ["haas"] },
  { name: "Audi", short: "AUD", color: "#D00000", drivers: "Bortoleto · Hülkenberg", keywords: ["audi", "sauber"] },
  { name: "Williams", short: "WIL", color: "#64C4FF", drivers: "Sainz · Albon", keywords: ["williams"] },
  { name: "Aston Martin", short: "AMR", color: "#229971", drivers: "Alonso · Stroll", keywords: ["aston martin"] },
  { name: "Cadillac", short: "CAD", color: "#64748B", drivers: "Bottas · Pérez", keywords: ["cadillac"] },
];

export const F1_DRIVERS_CATALOG: F1DriverCatalogItem[] = [
  { code: "ANT", num: 12, name: "Kimi Antonelli", team: "Mercedes", nat: "ITA", color: "#27F4D2" },
  { code: "VER", num: 3, name: "Max Verstappen", team: "Red Bull Racing", nat: "NED", color: "#3671C6" },
  { code: "RUS", num: 63, name: "George Russell", team: "Mercedes", nat: "GBR", color: "#27F4D2" },
  { code: "NOR", num: 1, name: "Lando Norris", team: "McLaren", nat: "GBR", color: "#FF8000" },
  { code: "HAM", num: 44, name: "Lewis Hamilton", team: "Ferrari", nat: "GBR", color: "#E80020" },
  { code: "LEC", num: 16, name: "Charles Leclerc", team: "Ferrari", nat: "MON", color: "#E80020" },
  { code: "PIA", num: 81, name: "Oscar Piastri", team: "McLaren", nat: "AUS", color: "#FF8000" },
  { code: "HAD", num: 6, name: "Isack Hadjar", team: "Red Bull Racing", nat: "FRA", color: "#3671C6" },
  { code: "LAW", num: 30, name: "Liam Lawson", team: "Racing Bulls", nat: "NZL", color: "#6692FF" },
  { code: "GAS", num: 10, name: "Pierre Gasly", team: "Alpine", nat: "FRA", color: "#FF87BC" },
  { code: "LIN", num: 41, name: "Arvid Lindblad", team: "Racing Bulls", nat: "GBR", color: "#6692FF" },
  { code: "COL", num: 43, name: "Franco Colapinto", team: "Alpine", nat: "ARG", color: "#FF87BC" },
  { code: "BEA", num: 87, name: "Oliver Bearman", team: "Haas F1 Team", nat: "GBR", color: "#94A3B8" },
  { code: "BOR", num: 5, name: "Gabriel Bortoleto", team: "Audi", nat: "BRA", color: "#D00000" },
  { code: "HUL", num: 27, name: "Nico Hülkenberg", team: "Audi", nat: "GER", color: "#D00000" },
  { code: "SAI", num: 55, name: "Carlos Sainz", team: "Williams", nat: "ESP", color: "#64C4FF" },
  { code: "OCO", num: 31, name: "Esteban Ocon", team: "Haas F1 Team", nat: "FRA", color: "#94A3B8" },
  { code: "ALO", num: 14, name: "Fernando Alonso", team: "Aston Martin", nat: "ESP", color: "#229971" },
  { code: "ALB", num: 23, name: "Alexander Albon", team: "Williams", nat: "THA", color: "#64C4FF" },
  { code: "BOT", num: 77, name: "Valtteri Bottas", team: "Cadillac", nat: "FIN", color: "#64748B" },
  { code: "PER", num: 11, name: "Sergio Pérez", team: "Cadillac", nat: "MEX", color: "#64748B" },
];

export const DEFAULT_PREFERENCES: UserPreferences = {
  clubIds: [],
  f1TeamNames: [],
  f1DriverCodes: [],
  onboardingComplete: false,
  mood: "default",
  refreshSec: 300,
  readIds: [],
  savedIds: [],
  predictions: {},
};

export function getClubCatalogItem(id: string): ClubCatalogItem | undefined {
  return CLUB_CATALOG.find((c) => c.id === id);
}

export function getClubCrestUrl(espnTeamId?: string): string | undefined {
  if (!espnTeamId) return undefined;
  return `https://a.espncdn.com/i/teamlogos/soccer/500/${espnTeamId}.png`;
}

export function getClubCrestByName(clubName: string): string | undefined {
  const hay = clubName.toLowerCase();
  const match = CLUB_CATALOG.find(
    (c) =>
      hay.includes(c.name.toLowerCase()) ||
      c.keywords.some((kw) => hay.includes(kw.toLowerCase()))
  );
  return match ? getClubCrestUrl(match.espnTeamId) : undefined;
}

const FOOTBALL_COVERS = [
  "/images/hero-football-stadium.jpg",
  "/images/news-football-match.jpg",
  "/images/news-transfer-tunnel.jpg",
];

const F1_COVERS = [
  "/images/hero-f1-night.jpg",
  "/images/news-f1-pitlane.jpg",
];

export function getStoryCoverImage(
  category: string,
  index = 0
): string {
  if (category === "F1") {
    return F1_COVERS[index % F1_COVERS.length];
  }
  return FOOTBALL_COVERS[index % FOOTBALL_COVERS.length];
}

export function sanitizePreferences(
  input: Partial<UserPreferences>
): UserPreferences {
  const validClubSet = new Set(CLUB_CATALOG.map((c) => c.id));
  const validTeamSet = new Set(F1_TEAMS_CATALOG.map((t) => t.name));
  const validDriverSet = new Set(F1_DRIVERS_CATALOG.map((d) => d.code));

  const clubIds = Array.from(
    new Set(
      (Array.isArray(input.clubIds) ? input.clubIds : []).filter((id) =>
        validClubSet.has(id)
      )
    )
  ).slice(0, MAX_CLUBS);

  const f1TeamNames = Array.from(
    new Set(
      (Array.isArray(input.f1TeamNames) ? input.f1TeamNames : []).filter((n) =>
        validTeamSet.has(n)
      )
    )
  ).slice(0, MAX_F1_TEAMS);

  const f1DriverCodes = Array.from(
    new Set(
      (Array.isArray(input.f1DriverCodes) ? input.f1DriverCodes : []).filter(
        (c) => validDriverSet.has(c)
      )
    )
  ).slice(0, MAX_F1_DRIVERS);

  return {
    clubIds,
    f1TeamNames,
    f1DriverCodes,
    onboardingComplete: Boolean(input.onboardingComplete),
    mood: input.mood || "default",
    refreshSec:
      typeof input.refreshSec === "number" ? input.refreshSec : 300,
    readIds: Array.isArray(input.readIds) ? input.readIds.slice(0, 200) : [],
    savedIds: Array.isArray(input.savedIds) ? input.savedIds.slice(0, 200) : [],
    predictions:
      input.predictions && typeof input.predictions === "object"
        ? input.predictions
        : {},
    updatedAt: new Date().toISOString(),
  };
}
