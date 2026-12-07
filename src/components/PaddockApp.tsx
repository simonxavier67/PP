"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_PREFERENCES,
  getClubCatalogItem,
  getStoryCoverImage,
  sanitizePreferences,
} from "@/lib/catalog";
import {
  FALLBACK_BRIEFING_STORIES,
  FALLBACK_F1_CLASSIFICATION,
  FALLBACK_F1_CONSTRUCTORS,
  FALLBACK_F1_DRIVERS,
  FALLBACK_F1_EVENT,
  FALLBACK_F1_RECENT_RACES,
  FALLBACK_F1_TEAMMATE_H2H,
  FALLBACK_LEAGUES,
  FALLBACK_MY_CLUBS,
  FALLBACK_TRANSFERS,
  SNAPSHOT_UPDATED_AT,
} from "@/lib/fallbackData";
import type {
  AuthUser,
  BriefingApiResponse,
  BriefingStory,
  F1ApiResponse,
  FeedSourceMode,
  LeagueDataset,
  LeagueId,
  LeaguesApiResponse,
  MainTabId,
  MoodId,
  MyTeamsApiResponse,
  TransferDispatch,
  TransfersApiResponse,
  UserPreferences,
} from "@/lib/types";
import { AuthModal } from "./AuthModal";
import { BrandMark } from "./BrandMark";
import { BriefingTab } from "./BriefingTab";
import { EditorialReaderModal, type ReaderItem } from "./EditorialReaderModal";
import { F1PitWallTab } from "./F1PitWallTab";
import { MyTeamsTab } from "./MyTeamsTab";
import { SpotlightHero } from "./SpotlightHero";
import { StatsCornerTab } from "./StatsCornerTab";
import { TransfersTab } from "./TransfersTab";
import {
  type OnboardingSelection,
  WelcomeOnboarding,
} from "./WelcomeOnboarding";

const LOCAL_USER_KEY = "pp_next_local_user_v2";
const THEME_KEY = "pp_next_theme_v1";

function profileStorageKey(user: AuthUser | null): string {
  return user
    ? `pp_next_prefs_${user.provider}_${user.id}`
    : "pp_next_prefs_guest_v2";
}

function loadLocalPreferences(user: AuthUser | null): UserPreferences {
  try {
    const raw = localStorage.getItem(profileStorageKey(user));
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return sanitizePreferences(parsed);
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function saveLocalPreferences(
  user: AuthUser | null,
  prefs: UserPreferences
): void {
  try {
    localStorage.setItem(profileStorageKey(user), JSON.stringify(prefs));
  } catch {
    // ignore quota errors
  }
}

const MOOD_OPTIONS: Array<{ id: MoodId; label: string; color: string }> = [
  { id: "default", label: "Editorial Crimson", color: "#B91C1C" },
  { id: "lfc", label: "Anfield Red", color: "#C8102E" },
  { id: "fcb", label: "Blaugrana Blue", color: "#1D4ED8" },
  { id: "f1", label: "Mercedes Teal", color: "#0D9488" },
  { id: "papaya", label: "McLaren Papaya", color: "#EA580C" },
];

const INITIAL_BRIEFING: BriefingApiResponse = {
  sourceMode: "snapshot",
  liveSourcesCount: 0,
  liveSources: [],
  updatedAt: SNAPSHOT_UPDATED_AT,
  stories: FALLBACK_BRIEFING_STORIES,
};

const INITIAL_F1: F1ApiResponse = {
  sourceMode: "snapshot",
  updatedAt: SNAPSHOT_UPDATED_AT,
  event: FALLBACK_F1_EVENT,
  classification: FALLBACK_F1_CLASSIFICATION,
  recentRaces: FALLBACK_F1_RECENT_RACES,
  drivers: FALLBACK_F1_DRIVERS,
  constructors: FALLBACK_F1_CONSTRUCTORS,
  teammateH2h: FALLBACK_F1_TEAMMATE_H2H,
};

const INITIAL_MY_TEAMS: MyTeamsApiResponse = {
  sourceMode: "snapshot",
  updatedAt: SNAPSHOT_UPDATED_AT,
  clubs: FALLBACK_MY_CLUBS,
};

const INITIAL_TRANSFERS: TransfersApiResponse = {
  sourceMode: "snapshot",
  updatedAt: SNAPSHOT_UPDATED_AT,
  transfers: FALLBACK_TRANSFERS,
};

function formatCountdown(sec: number): string {
  if (sec <= 0) return "Syncing…";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
}

export function PaddockApp() {
  const [activeTab, setActiveTab] = useState<MainTabId>("briefing");
  const [highlightedClub, setHighlightedClub] = useState<string | null>(null);

  // Onboarding / Personalization State
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [editingOnboarding, setEditingOnboarding] = useState<boolean>(false);
  const [pendingGoogleSelection, setPendingGoogleSelection] =
    useState<OnboardingSelection | null>(null);
  const [hydratedProfile, setHydratedProfile] = useState<boolean>(false);
  const [saveToast, setSaveToast] = useState<string>("");

  // Live API Data State
  const [briefing, setBriefing] = useState<BriefingApiResponse>(INITIAL_BRIEFING);
  const [f1, setF1] = useState<F1ApiResponse>(INITIAL_F1);
  const [myTeams, setMyTeams] = useState<MyTeamsApiResponse>(INITIAL_MY_TEAMS);
  const [transfers, setTransfers] =
    useState<TransfersApiResponse>(INITIAL_TRANSFERS);
  const [activeLeagueId, setActiveLeagueId] = useState<LeagueId>("pl");
  const [leaguesCache, setLeaguesCache] =
    useState<Record<LeagueId, LeagueDataset>>(FALLBACK_LEAGUES);
  const [leagueLoading, setLeagueLoading] = useState(false);

  // Sync & Auto-Refresh State
  const [refreshSec, setRefreshSec] = useState<number>(300);
  const [countdown, setCountdown] = useState<number>(300);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("");

  // Theme & Mood (Broadcast Dark Default)
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [mood, setMood] = useState<MoodId>("default");

  // User & Profile-Scoped State
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());
  const [predictions, setPredictions] = useState<Record<string, string>>({});

  // PWA Standalone App Install Prompt State
  const [installPrompt, setInstallPrompt] = useState<{
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
  } | null>(null);

  // Anti-Doomscroll 10-Min Focus Timer
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusRemaining, setFocusRemaining] = useState(600);

  // In-App Editorial Reader Modal State
  const [readerQueue, setReaderQueue] = useState<ReaderItem[]>([]);
  const [readerIndex, setReaderIndex] = useState<number>(-1);

  const activeLeagueRef = useRef<LeagueId>(activeLeagueId);
  const prefsRef = useRef<UserPreferences>(prefs);

  useEffect(() => {
    activeLeagueRef.current = activeLeagueId;
  }, [activeLeagueId]);

  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  const applyPreferencesToState = useCallback((next: UserPreferences) => {
    const clean = sanitizePreferences(next);
    setPrefs(clean);
    setReadIds(new Set(clean.readIds || []));
    setSavedIds(new Set(clean.savedIds || []));
    setPredictions(clean.predictions || {});
    setMood(clean.mood || "default");
    const rSec = typeof clean.refreshSec === "number" ? clean.refreshSec : 300;
    setRefreshSec(rSec);
    setCountdown(rSec || 300);
  }, []);

  // Hydrate theme, Google session, and server/local preferences on mount
  useEffect(() => {
    let cancelled = false;

    (async () => {
      let nextTheme: "light" | "dark" = "dark";
      try {
        const savedTheme = localStorage.getItem(THEME_KEY);
        if (savedTheme === "dark" || savedTheme === "light") {
          nextTheme = savedTheme;
        }
      } catch {
        // ignore
      }

      let activeUser: AuthUser | null = null;
      let loadedPrefs: UserPreferences | null = null;

      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { user?: AuthUser | null };
          if (data.user) {
            activeUser = data.user;
            // Fetch server-saved preferences for this Google account
            const prefRes = await fetch("/api/preferences", {
              cache: "no-store",
            });
            if (prefRes.ok) {
              const prefData = (await prefRes.json()) as {
                preferences?: UserPreferences | null;
              };
              if (prefData.preferences) {
                loadedPrefs = sanitizePreferences(prefData.preferences);
              }
            }
          }
        }
      } catch {
        // ignore
      }

      if (!activeUser) {
        try {
          const rawLocal = localStorage.getItem(LOCAL_USER_KEY);
          if (rawLocal) activeUser = JSON.parse(rawLocal) as AuthUser;
        } catch {
          // ignore
        }
      }

      if (!loadedPrefs) {
        loadedPrefs = loadLocalPreferences(activeUser);
      }

      if (cancelled) return;
      setTheme(nextTheme);
      setUser(activeUser);
      applyPreferencesToState(loadedPrefs);
      setHydratedProfile(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [applyPreferencesToState]);

  // Register PWA Service Worker & listen for native Install App prompt
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      const bip = e as unknown as {
        prompt: () => Promise<void>;
        userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
      };
      setInstallPrompt(bip);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  // Apply theme & mood attributes to <html>
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    if (mood === "default") {
      document.documentElement.removeAttribute("data-mood");
    } else {
      document.documentElement.setAttribute("data-mood", mood);
    }
  }, [mood]);

  // Persist user preferences locally AND to server for Google-authenticated users
  useEffect(() => {
    if (!hydratedProfile) return;
    const merged: UserPreferences = sanitizePreferences({
      ...prefs,
      mood,
      refreshSec,
      readIds: Array.from(readIds),
      savedIds: Array.from(savedIds),
      predictions,
    });

    saveLocalPreferences(user, merged);

    if (user?.provider === "google" && merged.onboardingComplete) {
      const timer = window.setTimeout(() => {
        void fetch("/api/preferences", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(merged),
        }).catch(() => {});
      }, 600);
      return () => window.clearTimeout(timer);
    }
  }, [
    hydratedProfile,
    user,
    prefs,
    mood,
    refreshSec,
    readIds,
    savedIds,
    predictions,
  ]);

  const buildQueryParams = useCallback((p: UserPreferences) => {
    const params = new URLSearchParams();
    if (p.clubIds.length > 0) params.set("clubs", p.clubIds.join(","));
    if (p.f1TeamNames.length > 0)
      params.set("f1Teams", p.f1TeamNames.join(","));
    if (p.f1DriverCodes.length > 0)
      params.set("f1Drivers", p.f1DriverCodes.join(","));
    return params.toString();
  }, []);

  const fetchLeague = useCallback(async (id: LeagueId) => {
    setLeagueLoading(true);
    try {
      const clubsParam = prefsRef.current.clubIds.join(",");
      const url = clubsParam
        ? `/api/leagues?league=${id}&clubs=${encodeURIComponent(clubsParam)}`
        : `/api/leagues?league=${id}`;
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as LeaguesApiResponse;
        if (data?.league) {
          setLeaguesCache((prev) => ({ ...prev, [id]: data.league }));
        }
      }
    } catch {
      // keep fallback
    } finally {
      setLeagueLoading(false);
    }
  }, []);

  const syncAllFeeds = useCallback(
    async (overridePrefs?: UserPreferences) => {
      const p = overridePrefs || prefsRef.current;
      const qs = buildQueryParams(p);
      const qSuffix = qs ? `?${qs}` : "";
      const clubsQs =
        p.clubIds.length > 0
          ? `&clubs=${encodeURIComponent(p.clubIds.join(","))}`
          : "";

      setIsSyncing(true);
      try {
        const [bRes, fRes, mRes, tRes, lRes] = await Promise.allSettled([
          fetch(`/api/briefing${qSuffix}`, { cache: "no-store" }),
          fetch("/api/f1", { cache: "no-store" }),
          fetch(
            p.clubIds.length > 0
              ? `/api/my-teams?clubs=${encodeURIComponent(p.clubIds.join(","))}`
              : "/api/my-teams",
            { cache: "no-store" }
          ),
          fetch(
            p.clubIds.length > 0
              ? `/api/transfers?clubs=${encodeURIComponent(p.clubIds.join(","))}`
              : "/api/transfers",
            { cache: "no-store" }
          ),
          fetch(`/api/leagues?league=${activeLeagueRef.current}${clubsQs}`, {
            cache: "no-store",
          }),
        ]);

        if (bRes.status === "fulfilled" && bRes.value.ok) {
          const data = (await bRes.value.json()) as BriefingApiResponse;
          if (data?.stories?.length) setBriefing(data);
        }
        if (fRes.status === "fulfilled" && fRes.value.ok) {
          const data = (await fRes.value.json()) as F1ApiResponse;
          if (data?.drivers?.length) setF1(data);
        }
        if (mRes.status === "fulfilled" && mRes.value.ok) {
          const data = (await mRes.value.json()) as MyTeamsApiResponse;
          if (data?.clubs?.length) setMyTeams(data);
        }
        if (tRes.status === "fulfilled" && tRes.value.ok) {
          const data = (await tRes.value.json()) as TransfersApiResponse;
          if (data?.transfers?.length) setTransfers(data);
        }
        if (lRes.status === "fulfilled" && lRes.value.ok) {
          const data = (await lRes.value.json()) as LeaguesApiResponse;
          if (data?.league) {
            setLeaguesCache((prev) => ({
              ...prev,
              [activeLeagueRef.current]: data.league,
            }));
          }
        }

        setLastSyncedAt(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
      } finally {
        setIsSyncing(false);
      }
    },
    [buildQueryParams]
  );

  // Sync live feeds once preferences hydrate and onboarding is complete
  useEffect(() => {
    if (!hydratedProfile || !prefs.onboardingComplete) return;
    const timer = window.setTimeout(() => {
      void syncAllFeeds(prefs);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [hydratedProfile, prefs, syncAllFeeds]);

  // Real auto-refresh countdown & visibility-aware polling
  useEffect(() => {
    if (refreshSec <= 0 || !prefs.onboardingComplete) return;

    const interval = window.setInterval(() => {
      if (document.hidden) return;
      setCountdown((prev) => {
        if (prev <= 1) {
          void syncAllFeeds();
          return refreshSec;
        }
        return prev - 1;
      });
    }, 1000);

    function handleVisibility() {
      if (!document.hidden) {
        void syncAllFeeds();
        setCountdown(refreshSec);
      }
    }

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refreshSec, prefs.onboardingComplete, syncAllFeeds]);

  // Anti-doomscroll 10-minute Focus Session Timer
  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusRemaining((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning]);

  function flashToast(msg: string) {
    setSaveToast(msg);
    window.setTimeout(() => setSaveToast(""), 4200);
  }

  // Called when user completes or edits onboarding selections
  async function handleCompleteOnboarding(selection: OnboardingSelection) {
    const nextPrefs = sanitizePreferences({
      ...prefs,
      clubIds: selection.clubIds,
      f1TeamNames: selection.f1TeamNames,
      f1DriverCodes: selection.f1DriverCodes,
      onboardingComplete: true,
      mood,
      refreshSec,
      readIds: Array.from(readIds),
      savedIds: Array.from(savedIds),
      predictions,
    });

    setPrefs(nextPrefs);
    saveLocalPreferences(user, nextPrefs);
    setEditingOnboarding(false);
    setPendingGoogleSelection(null);

    if (user?.provider === "google") {
      try {
        await fetch("/api/preferences", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextPrefs),
        });
        flashToast("Saved to your Google account — restored automatically on every visit.");
      } catch {
        flashToast("Saved locally.");
      }
    } else {
      flashToast("Lineup saved in this browser. Sign in with Google anytime to sync across visits.");
    }

    void syncAllFeeds(nextPrefs);
  }

  // Called when user completes Google OAuth inside AuthModal
  async function handleGoogleLogin(gUser: AuthUser) {
    setUser(gUser);

    // 1. If they picked teams on Welcome page and clicked "Sign in with Google & Save Forever", save those picks immediately!
    if (pendingGoogleSelection) {
      const nextPrefs = sanitizePreferences({
        ...prefs,
        clubIds: pendingGoogleSelection.clubIds,
        f1TeamNames: pendingGoogleSelection.f1TeamNames,
        f1DriverCodes: pendingGoogleSelection.f1DriverCodes,
        onboardingComplete: true,
        mood,
        refreshSec,
        readIds: Array.from(readIds),
        savedIds: Array.from(savedIds),
        predictions,
      });
      applyPreferencesToState(nextPrefs);
      saveLocalPreferences(gUser, nextPrefs);
      setEditingOnboarding(false);
      setPendingGoogleSelection(null);

      try {
        await fetch("/api/preferences", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextPrefs),
        });
      } catch {
        // ignore
      }
      flashToast(`Welcome ${gUser.name.split(" ")[0]}! Your clubs & F1 picks are saved to your Google account.`);
      void syncAllFeeds(nextPrefs);
      return;
    }

    // 2. Otherwise check if this returning Google user ALREADY has saved preferences on the server!
    try {
      const res = await fetch("/api/preferences", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          preferences?: UserPreferences | null;
        };
        if (data.preferences && data.preferences.onboardingComplete) {
          const restored = sanitizePreferences(data.preferences);
          applyPreferencesToState(restored);
          saveLocalPreferences(gUser, restored);
          setEditingOnboarding(false);
          flashToast(`Welcome back, ${gUser.name.split(" ")[0]}! Loaded your saved clubs & F1 lineup.`);
          void syncAllFeeds(restored);
          return;
        }
      }
    } catch {
      // ignore
    }

    // 3. If they already picked teams as a guest before signing in, upload those picks to their Google account!
    if (prefs.onboardingComplete) {
      const merged = sanitizePreferences({
        ...prefs,
        mood,
        refreshSec,
        readIds: Array.from(readIds),
        savedIds: Array.from(savedIds),
        predictions,
      });
      saveLocalPreferences(gUser, merged);
      try {
        await fetch("/api/preferences", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(merged),
        });
      } catch {
        // ignore
      }
      flashToast(`Signed in as ${gUser.name.split(" ")[0]} — your current clubs & F1 picks are now saved!`);
      return;
    }

    // 4. Brand-new Google user with no saved teams yet: keep them on Welcome page so they can pick!
    flashToast(`Signed in as ${gUser.name.split(" ")[0]}! Pick your clubs & F1 favorites below to save them.`);
  }

  function handleLocalLogin(name: string, email: string) {
    const localUser: AuthUser = {
      id: email.toLowerCase(),
      name,
      email,
      provider: "local",
    };
    try {
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(localUser));
    } catch {
      // ignore
    }
    setUser(localUser);

    if (pendingGoogleSelection) {
      const nextPrefs = sanitizePreferences({
        ...prefs,
        ...pendingGoogleSelection,
        onboardingComplete: true,
      });
      applyPreferencesToState(nextPrefs);
      saveLocalPreferences(localUser, nextPrefs);
      setEditingOnboarding(false);
      setPendingGoogleSelection(null);
      void syncAllFeeds(nextPrefs);
      return;
    }

    const existing = loadLocalPreferences(localUser);
    if (existing.onboardingComplete) {
      applyPreferencesToState(existing);
      setEditingOnboarding(false);
      void syncAllFeeds(existing);
    } else if (prefs.onboardingComplete) {
      saveLocalPreferences(localUser, prefs);
    }
  }

  async function handleSignOut() {
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
      localStorage.removeItem(LOCAL_USER_KEY);
    } catch {
      // ignore
    }
    setUser(null);
    const guestPrefs = loadLocalPreferences(null);
    applyPreferencesToState(guestPrefs);
  }

  function handleExportJson() {
    const payload: UserPreferences = sanitizePreferences({
      ...prefs,
      mood,
      refreshSec,
      readIds: Array.from(readIds),
      savedIds: Array.from(savedIds),
      predictions,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "paddock-and-pitch-profile.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportJson(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<UserPreferences>;
        const clean = sanitizePreferences({ ...parsed, onboardingComplete: true });
        applyPreferencesToState(clean);
        void syncAllFeeds(clean);
      } catch {
        // ignore invalid file
      }
    };
    reader.readAsText(file);
  }

  const overallFeedMode: FeedSourceMode = useMemo(() => {
    const modes = [
      briefing.sourceMode,
      f1.sourceMode,
      myTeams.sourceMode,
      transfers.sourceMode,
    ];
    if (modes.some((m) => m === "live")) return "live";
    if (modes.some((m) => m === "hybrid")) return "hybrid";
    return "snapshot";
  }, [
    briefing.sourceMode,
    f1.sourceMode,
    myTeams.sourceMode,
    transfers.sourceMode,
  ]);

  const selectedClubNames = useMemo(
    () =>
      prefs.clubIds
        .map((id) => getClubCatalogItem(id)?.name)
        .filter((x): x is string => Boolean(x)),
    [prefs.clubIds]
  );

  const selectedShortSummary = useMemo(() => {
    const parts = [
      ...prefs.clubIds
        .map((id) => getClubCatalogItem(id)?.short)
        .filter(Boolean),
      ...prefs.f1DriverCodes,
    ];
    return parts.length > 0
      ? parts.slice(0, 6).join(" · ")
      : "Top 5 Leagues · UCL · Formula 1";
  }, [prefs.clubIds, prefs.f1DriverCodes]);

  const readCount = briefing.stories.filter((s) => readIds.has(s.id)).length;
  const totalStories = Math.max(1, briefing.stories.length);
  const progressPct = Math.round((readCount / totalStories) * 100);
  const ringCircumference = 2 * Math.PI * 13;
  const ringOffset = ringCircumference * (1 - progressPct / 100);

  function openStoryInReader(
    story: BriefingStory,
    visibleList: BriefingStory[]
  ) {
    const queue: ReaderItem[] = visibleList.map((s, i) => ({
      id: s.id,
      tag: s.clubTag,
      source: s.source,
      meta: `${s.time} · ${s.readMin} min read`,
      title: s.title,
      image: s.image || getStoryCoverImage(s.category, i),
      url: s.url,
      isLive: s.isLive,
      stats: s.stats,
      paragraphs: s.paragraphs,
      takeaways: s.takeaways,
      next: s.next,
      canMarkRead: true,
    }));
    const idx = Math.max(
      0,
      visibleList.findIndex((s) => s.id === story.id)
    );
    setReaderQueue(queue);
    setReaderIndex(idx);
  }

  function openTransferInReader(
    item: TransferDispatch,
    visibleList: TransferDispatch[]
  ) {
    const queue: ReaderItem[] = visibleList.map((t) => ({
      id: t.id,
      tag: t.statusLabel,
      source: t.source,
      meta: t.date,
      title: `${t.player} — ${t.from} → ${t.to}`,
      image: t.image || "/images/news-transfer-tunnel.jpg",
      url: t.url,
      isLive: t.isLive,
      stats: t.stats,
      paragraphs: t.paragraphs,
      takeaways: t.takeaways,
      next: t.next,
      canMarkRead: false,
    }));
    const idx = Math.max(
      0,
      visibleList.findIndex((t) => t.id === item.id)
    );
    setReaderQueue(queue);
    setReaderIndex(idx);
  }

  const currentReaderItem =
    readerIndex >= 0 && readerIndex < readerQueue.length
      ? readerQueue[readerIndex]
      : null;

  const refreshLabel =
    refreshSec === 0
      ? "Manual"
      : refreshSec < 60
        ? `${refreshSec}s`
        : `${Math.round(refreshSec / 60)}m`;

  // Show Welcome & Onboarding page for newcomers (or when user clicks "Edit My Teams")
  const showWelcomePage =
    hydratedProfile && (!prefs.onboardingComplete || editingOnboarding);

  if (!hydratedProfile) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 24,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <BrandMark />
          <div style={{ fontSize: 13, color: "var(--fg-muted)", fontWeight: 600 }}>
            Loading Paddock &amp; Pitch…
          </div>
        </div>
      </div>
    );
  }

  if (showWelcomePage) {
    return (
      <>
        <WelcomeOnboarding
          initialSelection={{
            clubIds: prefs.clubIds,
            f1TeamNames: prefs.f1TeamNames,
            f1DriverCodes: prefs.f1DriverCodes,
          }}
          user={user}
          isEditing={editingOnboarding}
          theme={theme}
          onToggleTheme={() =>
            setTheme((t) => (t === "dark" ? "light" : "dark"))
          }
          onOpenGoogleAuth={(pending) => {
            setPendingGoogleSelection(pending || null);
            setAuthModalOpen(true);
          }}
          onComplete={(sel) => {
            void handleCompleteOnboarding(sel);
          }}
          onCancelEdit={
            editingOnboarding ? () => setEditingOnboarding(false) : undefined
          }
        />

        <AuthModal
          open={authModalOpen}
          user={user}
          readCount={readIds.size}
          savedCount={savedIds.size}
          refreshLabel={refreshLabel}
          onClose={() => setAuthModalOpen(false)}
          onGoogleLogin={(gUser) => {
            void handleGoogleLogin(gUser);
          }}
          onLocalLogin={handleLocalLogin}
          onSignOut={handleSignOut}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
        />
      </>
    );
  }

  return (
    <>
      <header className="top-header">
        <div className="app-container">
          <div className="header-bar">
            <div className="brand-group">
              <BrandMark />
              <div>
                <h1 className="brand-title">Paddock &amp; Pitch</h1>
                <div className="brand-sub">
                  <span>Anti-Doomscroll Sports Desk</span>
                  <span>·</span>
                  <span className="mono">{selectedShortSummary}</span>
                </div>
              </div>
            </div>

            <div className="header-controls">
              {/* Circular Briefing Progress Ring */}
              <div
                title={`${readCount} of ${briefing.stories.length} briefing stories read`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 10px",
                  borderRadius: 10,
                  border: "1px solid var(--border)",
                  background: "var(--surface)",
                  fontSize: 12,
                }}
              >
                <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
                  <circle
                    cx="16"
                    cy="16"
                    r="13"
                    fill="none"
                    stroke="var(--border)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="16"
                    cy="16"
                    r="13"
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    transform="rotate(-90 16 16)"
                  />
                </svg>
                <span className="mono tabular" style={{ fontWeight: 800 }}>
                  {readCount}/{briefing.stories.length}
                </span>
              </div>

              {/* 10-Min Anti-Doomscroll Focus Timer */}
              <button
                type="button"
                className={`btn btn-sm mono tabular ${focusRunning ? "btn-accent" : ""}`}
                onClick={() => {
                  if (focusRemaining === 0) setFocusRemaining(600);
                  setFocusRunning((r) => !r);
                }}
                title="10-minute anti-doomscroll focus session timer"
              >
                {focusRemaining === 0
                  ? "Focus Done · Reset"
                  : `Focus ${Math.floor(focusRemaining / 60)}:${String(
                      focusRemaining % 60
                    ).padStart(2, "0")}`}
              </button>

              {/* Edit Supported Clubs / F1 Teams / Drivers */}
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setEditingOnboarding(true)}
                title="Customize your supported clubs (max 5), F1 teams (max 3), and F1 drivers (max 2)"
              >
                ⚙ Edit Teams
              </button>

              {/* Club Mood Switcher */}
              <div className="mood-bar" aria-label="Club Accent Mood">
                {MOOD_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`mood-dot ${mood === m.id ? "active" : ""}`}
                    style={{ background: m.color }}
                    title={`Accent: ${m.label}`}
                    aria-label={`Set club mood to ${m.label}`}
                    onClick={() => setMood(m.id)}
                  />
                ))}
              </div>

              {/* Light / Dark Toggle */}
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
                aria-label="Toggle light or dark mode"
              >
                {theme === "dark" ? "☀ Light" : "☾ Dark"}
              </button>

              {/* Native 1-Click PWA Install App Button (shown when supported) */}
              {installPrompt && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={async () => {
                    await installPrompt.prompt();
                    const res = await installPrompt.userChoice;
                    if (res.outcome === "accepted") {
                      setInstallPrompt(null);
                      flashToast("Paddock & Pitch installed as a standalone app!");
                    }
                  }}
                >
                  ⬇ Install App
                </button>
              )}

              {/* Google Sign-In / Profile */}
              <button
                type="button"
                className="btn btn-sm btn-accent"
                onClick={() => {
                  setPendingGoogleSelection(null);
                  setAuthModalOpen(true);
                }}
              >
                {user ? user.name.split(" ")[0] : "Google Sign-In"}
              </button>
            </div>
          </div>

          {/* Auto-Refresh & Live Sync Bar */}
          <div className="sync-strip">
            <div className="sync-left">
              <span
                className={`badge ${
                  overallFeedMode === "live"
                    ? "badge-win"
                    : overallFeedMode === "hybrid"
                      ? "badge-info"
                      : "badge-neutral"
                }`}
              >
                {overallFeedMode === "live"
                  ? `LIVE SERVER SYNC (${briefing.liveSourcesCount || 1}+ FEEDS)`
                  : overallFeedMode === "hybrid"
                    ? "HYBRID LIVE + VERIFIED"
                    : "VERIFIED 6 DEC 2026 SNAPSHOT"}
              </span>
              <span className="tabular" style={{ color: "var(--fg-muted)" }}>
                {lastSyncedAt
                  ? `Last checked ${lastSyncedAt}`
                  : "Initializing live feeds…"}
              </span>
              {refreshSec > 0 && (
                <span className="mono tabular" style={{ color: "var(--fg-muted)" }}>
                  · Next auto-sync in {formatCountdown(countdown)}
                </span>
              )}
              {saveToast && (
                <span className="badge badge-win">{saveToast}</span>
              )}
            </div>

            <div className="sync-right">
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span style={{ color: "var(--fg-muted)" }}>Auto-Refresh:</span>
                <select
                  className="select-control"
                  style={{ padding: "4px 8px" }}
                  value={refreshSec}
                  onChange={(e) => {
                    const sec = Number(e.target.value);
                    setRefreshSec(sec);
                    setCountdown(sec);
                  }}
                >
                  <option value={60}>Every 1m</option>
                  <option value={300}>Every 5m</option>
                  <option value={900}>Every 15m</option>
                  <option value={1800}>Every 30m</option>
                  <option value={0}>Manual only</option>
                </select>
              </label>

              <button
                type="button"
                className="btn btn-sm"
                disabled={isSyncing}
                onClick={() => {
                  void syncAllFeeds();
                  if (refreshSec > 0) setCountdown(refreshSec);
                }}
              >
                {isSyncing ? "Syncing…" : "↻ Sync Now"}
              </button>
            </div>
          </div>

          {/* Main Navigation Tabs */}
          <nav className="nav-tabs" role="tablist" aria-label="Primary Sections">
            {(
              [
                {
                  id: "briefing" as const,
                  label: "Daily Briefing",
                  count: String(briefing.stories.length),
                },
                {
                  id: "myteams" as const,
                  label: "My Teams & F1",
                  count: String(myTeams.clubs.length + 1),
                },
                {
                  id: "f1" as const,
                  label: "F1 Pit Wall",
                  count: f1.event.round,
                },
                {
                  id: "leagues" as const,
                  label: "Stats Corner",
                  count: "Top 5 + UCL",
                },
                {
                  id: "transfers" as const,
                  label: "Fabrizio Romano",
                  count: String(transfers.transfers.length),
                },
              ]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                className={`nav-tab ${activeTab === t.id ? "active" : ""}`}
                onClick={() => setActiveTab(t.id)}
              >
                <span>{t.label}</span>
                <span className="tab-count">{t.count}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="app-container main-content">
        <SpotlightHero
          f1={f1}
          clubs={myTeams.clubs}
          favoriteF1Teams={prefs.f1TeamNames}
          favoriteF1Drivers={prefs.f1DriverCodes}
          onNavigateTab={(tab) => setActiveTab(tab)}
          onOpenTopStory={() => {
            if (briefing.stories[0]) {
              openStoryInReader(briefing.stories[0], briefing.stories);
            }
          }}
          onJumpToClub={(clubId) => {
            setHighlightedClub(clubId);
            setActiveTab("myteams");
          }}
        />

        {activeTab === "briefing" && (
          <BriefingTab
            stories={briefing.stories}
            clubs={myTeams.clubs}
            readIds={readIds}
            savedIds={savedIds}
            onToggleRead={(id) =>
              setReadIds((prev) => {
                const next = new Set(prev);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
              })
            }
            onToggleSave={(id) =>
              setSavedIds((prev) => {
                const next = new Set(prev);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
              })
            }
            onMarkAllRead={() =>
              setReadIds(new Set(briefing.stories.map((s) => s.id)))
            }
            onOpenStory={openStoryInReader}
            onJumpToMyTeams={() => setActiveTab("myteams")}
          />
        )}

        {activeTab === "myteams" && (
          <MyTeamsTab
            clubs={myTeams.clubs}
            f1={f1}
            favoriteF1Teams={prefs.f1TeamNames}
            favoriteF1Drivers={prefs.f1DriverCodes}
            predictions={predictions}
            highlightedClubId={highlightedClub}
            onSelectPrediction={(matchId, pick) =>
              setPredictions((prev) => ({ ...prev, [matchId]: pick }))
            }
          />
        )}

        {activeTab === "f1" && (
          <F1PitWallTab
            f1={f1}
            favoriteF1Teams={prefs.f1TeamNames}
            favoriteF1Drivers={prefs.f1DriverCodes}
          />
        )}

        {activeTab === "leagues" && (
          <StatsCornerTab
            activeLeagueId={activeLeagueId}
            leagueData={leaguesCache[activeLeagueId]}
            leagueLoading={leagueLoading}
            onSelectLeague={(id) => {
              setActiveLeagueId(id);
              void fetchLeague(id);
            }}
            f1={f1}
            clubs={myTeams.clubs}
            favoriteF1Drivers={prefs.f1DriverCodes}
          />
        )}

        {activeTab === "transfers" && (
          <TransfersTab
            transfers={transfers.transfers}
            selectedClubNames={selectedClubNames}
            onOpenTransfer={openTransferInReader}
          />
        )}
      </main>

      <footer className="app-container app-footer">
        <div>
          Paddock &amp; Pitch · Universal Live Sports Desk · Distraction-free in-app reading.
        </div>
        <div className="footer-links">
          <a href="https://www.formula1.com/" target="_blank" rel="noopener noreferrer">
            Formula1.com
          </a>
          <a href="https://www.bbc.com/sport/football" target="_blank" rel="noopener noreferrer">
            BBC Sport
          </a>
          <a href="https://www.skysports.com/football" target="_blank" rel="noopener noreferrer">
            Sky Sports
          </a>
          <a href="https://www.uefa.com/uefachampionsleague/" target="_blank" rel="noopener noreferrer">
            UEFA.com
          </a>
        </div>
      </footer>

      <EditorialReaderModal
        item={currentReaderItem}
        currentIndex={readerIndex}
        totalCount={readerQueue.length}
        isSaved={currentReaderItem ? savedIds.has(currentReaderItem.id) : false}
        onClose={() => setReaderIndex(-1)}
        onPrev={() => setReaderIndex((i) => Math.max(0, i - 1))}
        onNext={() =>
          setReaderIndex((i) => Math.min(readerQueue.length - 1, i + 1))
        }
        onToggleSave={() => {
          if (!currentReaderItem) return;
          setSavedIds((prev) => {
            const next = new Set(prev);
            if (next.has(currentReaderItem.id)) next.delete(currentReaderItem.id);
            else next.add(currentReaderItem.id);
            return next;
          });
        }}
        onMarkReadAndNext={() => {
          if (!currentReaderItem) return;
          setReadIds((prev) => new Set(prev).add(currentReaderItem.id));
          if (readerIndex < readerQueue.length - 1) {
            setReaderIndex((i) => i + 1);
          } else {
            setReaderIndex(-1);
          }
        }}
      />

      <AuthModal
        open={authModalOpen}
        user={user}
        readCount={readIds.size}
        savedCount={savedIds.size}
        refreshLabel={refreshLabel}
        onClose={() => setAuthModalOpen(false)}
        onGoogleLogin={(gUser) => {
          void handleGoogleLogin(gUser);
        }}
        onLocalLogin={handleLocalLogin}
        onSignOut={handleSignOut}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
      />
    </>
  );
}
