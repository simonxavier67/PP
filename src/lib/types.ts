export type FeedSourceMode = "live" | "hybrid" | "snapshot";

export interface EditorialStatTile {
  label: string;
  value: string;
}

export interface BriefingStory {
  id: string;
  category:
    | "F1"
    | "Premier League"
    | "La Liga"
    | "Bundesliga"
    | "Serie A"
    | "Ligue 1"
    | "Champions League";
  myTeam: boolean;
  clubTag: string;
  accent: string;
  source: string;
  time: string;
  publishedAt?: string;
  readMin: number;
  title: string;
  summary: string;
  takeaways: string[];
  paragraphs: string[];
  stats?: EditorialStatTile[];
  next?: string;
  url: string;
  image?: string;
  isLive?: boolean;
}

export interface BriefingApiResponse {
  sourceMode: FeedSourceMode;
  liveSourcesCount: number;
  liveSources: string[];
  updatedAt: string;
  stories: BriefingStory[];
}

export interface F1RaceResultRow {
  pos: number;
  driver: string;
  code: string;
  team: string;
  color: string;
  time: string;
}

export interface F1RecentRace {
  gp: string;
  round: string;
  date: string;
  podium: string[];
  note: string;
}

export interface F1DriverStanding {
  pos: number;
  num: number;
  driver: string;
  code: string;
  nat: string;
  team: string;
  color: string;
  pts: number;
  wins: number;
  podiums: number;
  badge?: string;
}

export interface F1ConstructorStanding {
  pos: number;
  team: string;
  drivers: string;
  color: string;
  pts: number;
  badge?: string;
}

export interface F1TeammateSplit {
  team: string;
  color: string;
  d1: string;
  p1: number;
  d2: string;
  p2: number;
}

export interface F1EventStatus {
  status: "completed" | "upcoming" | "live";
  season: string;
  round: string;
  totalRounds: number;
  raceName: string;
  circuit: string;
  dateLabel: string;
  headline: string;
  subline: string;
  winner?: string;
  winnerTime?: string;
  fastestLap?: string;
  poleNote?: string;
  nextRaceName?: string;
  nextRaceDate?: string;
}

export interface F1ApiResponse {
  sourceMode: FeedSourceMode;
  updatedAt: string;
  event: F1EventStatus;
  classification: F1RaceResultRow[];
  recentRaces: F1RecentRace[];
  drivers: F1DriverStanding[];
  constructors: F1ConstructorStanding[];
  teammateH2h: F1TeammateSplit[];
}

export type LeagueId =
  | "pl"
  | "laliga"
  | "bundesliga"
  | "seriea"
  | "ligue1"
  | "ucl";

export interface LeagueTableRow {
  pos: number;
  club: string;
  logo?: string;
  p: number;
  w: number;
  d: number;
  l: number;
  gd: number;
  pts: number;
  fav?: boolean;
}

export interface LeagueScorer {
  player: string;
  club: string;
  val: number;
  fav?: boolean;
}

export interface LeagueMetric {
  label: string;
  value: string;
}

export interface LeagueDataset {
  id: LeagueId;
  name: string;
  meta: string;
  uclCut: number;
  uelCut: number;
  table: LeagueTableRow[];
  scorers: LeagueScorer[];
  metrics: LeagueMetric[];
  legend: string;
}

export interface LeaguesApiResponse {
  sourceMode: FeedSourceMode;
  updatedAt: string;
  league: LeagueDataset;
}

export interface ClubRecentMatch {
  res: "W" | "D" | "L";
  date: string;
  comp: string;
  opp: string;
  oppLogo?: string;
  score: string;
  detail: string;
}

export interface ClubUpcomingMatch {
  date: string;
  time: string;
  comp: string;
  opp: string;
  oppLogo?: string;
  venue: string;
}

export interface MyClubProfile {
  id: string;
  name: string;
  short: string;
  accent: string;
  logo?: string;
  leagueLabel?: string;
  manager: string;
  standing: string;
  topScorer: string;
  form: Array<"W" | "D" | "L">;
  recent: ClubRecentMatch[];
  upcoming: ClubUpcomingMatch[];
}

export interface MyTeamsApiResponse {
  sourceMode: FeedSourceMode;
  updatedAt: string;
  clubs: MyClubProfile[];
}

export type TransferStatus = "here-we-go" | "talks" | "contract" | "denied";

export interface TransferDispatch {
  id: string;
  player: string;
  from: string;
  to: string;
  status: TransferStatus;
  statusLabel: string;
  stage: 1 | 2 | 3 | 4;
  myClub: boolean;
  clubTags?: string[];
  date: string;
  quote: string;
  detail: string;
  stats: EditorialStatTile[];
  paragraphs: string[];
  takeaways: string[];
  next: string;
  url: string;
  image?: string;
  source: string;
  isLive?: boolean;
}

export interface TransfersApiResponse {
  sourceMode: FeedSourceMode;
  updatedAt: string;
  transfers: TransferDispatch[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  picture?: string;
  provider: "google" | "local";
}

export interface QuizQuestion {
  id: string;
  tag: string;
  question: string;
  options: string[];
  correct: number;
  fact: string;
}

export interface PredictorMatch {
  id: string;
  tag: string;
  title: string;
  options: string[];
}

export interface VersusFootballPlayer {
  id: string;
  name: string;
  club: string;
  league: string;
  goals: number;
  assists: number;
  apps: number;
  gpg: number;
  color: string;
}

export interface MyClubSeasonStat {
  id: string;
  name: string;
  pos: string;
  accent: string;
  winPct: number;
  ppg: string;
  gd: string;
  leader: string;
}

export type MoodId = "default" | "lfc" | "fcb" | "f1" | "papaya";
export type MainTabId = "briefing" | "myteams" | "f1" | "leagues" | "transfers";

export interface ClubCatalogItem {
  id: string;
  name: string;
  short: string;
  leagueId: Exclude<LeagueId, "ucl">;
  leagueLabel: string;
  espnLeague: string;
  espnTeamId: string;
  accent: string;
  keywords: string[];
}

export interface F1TeamCatalogItem {
  name: string;
  short: string;
  color: string;
  drivers: string;
  keywords: string[];
}

export interface F1DriverCatalogItem {
  code: string;
  num: number;
  name: string;
  team: string;
  nat: string;
  color: string;
}

export interface UserPreferences {
  clubIds: string[];
  f1TeamNames: string[];
  f1DriverCodes: string[];
  onboardingComplete: boolean;
  mood?: MoodId;
  refreshSec?: number;
  readIds?: string[];
  savedIds?: string[];
  predictions?: Record<string, string>;
  updatedAt?: string;
}
