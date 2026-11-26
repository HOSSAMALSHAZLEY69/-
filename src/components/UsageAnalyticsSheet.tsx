import React, {useEffect, useMemo, useState} from 'react';
import {
  Activity,
  BarChart3,
  Clock,
  Globe,
  Monitor,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  type Timestamp,
} from 'firebase/firestore';
import {useFirebaseAuth} from '../context/FirebaseAuthContext';
import {useI18n} from '../i18n/I18nContext';
import {firestoreDb, handleFirestoreError, OperationType} from '../lib/firebase';
import {formatArabicDateTime} from '../utils/clipboard';
import {BottomSheet} from './BottomSheet';

interface AppUserDoc {
  id: string;
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  language: 'ar' | 'en';
  platform: 'mobile' | 'desktop' | 'pwa';
  visitCount: number;
  promptsCount: number;
  projectsCount: number;
  createdAt?: Timestamp | null;
  lastSeenAt?: Timestamp | null;
}

interface UsageSessionDoc {
  id: string;
  uid: string;
  dateKey: string;
  language: 'ar' | 'en';
  platform: 'mobile' | 'desktop' | 'pwa';
  createdAt?: Timestamp | null;
}

interface UsageAnalyticsSheetProps {
  open: boolean;
  onClose: () => void;
}

function getDateKeyDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export const UsageAnalyticsSheet: React.FC<UsageAnalyticsSheetProps> = ({
  open,
  onClose,
}) => {
  const {lang, t} = useI18n();
  const {authReady, user, isAdmin} = useFirebaseAuth();

  const [users, setUsers] = useState<AppUserDoc[]>([]);
  const [sessions, setSessions] = useState<UsageSessionDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !authReady || !user || !isAdmin) return;

    setLoading(true);
    setErrorMsg(null);

    const usersQuery = query(
      collection(firestoreDb, 'app_users'),
      orderBy('lastSeenAt', 'desc'),
      limit(200)
    );
    const sessionsQuery = query(
      collection(firestoreDb, 'usage_sessions'),
      orderBy('createdAt', 'desc'),
      limit(500)
    );

    let usersLoaded = false;
    let sessionsLoaded = false;
    const checkDone = () => {
      if (usersLoaded && sessionsLoaded) setLoading(false);
    };

    const unsubUsers = onSnapshot(
      usersQuery,
      (snap) => {
        const list: AppUserDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AppUserDoc, 'id'>),
        }));
        setUsers(list);
        usersLoaded = true;
        checkDone();
      },
      (err) => {
        setLoading(false);
        setErrorMsg(t.analytics.loadError);
        try {
          handleFirestoreError(err, OperationType.LIST, 'app_users');
        } catch {
          // Structured error logged
        }
      }
    );

    const unsubSessions = onSnapshot(
      sessionsQuery,
      (snap) => {
        const list: UsageSessionDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<UsageSessionDoc, 'id'>),
        }));
        setSessions(list);
        sessionsLoaded = true;
        checkDone();
      },
      (err) => {
        setLoading(false);
        setErrorMsg(t.analytics.loadError);
        try {
          handleFirestoreError(err, OperationType.LIST, 'usage_sessions');
        } catch {
          // Structured error logged
        }
      }
    );

    return () => {
      unsubUsers();
      unsubSessions();
    };
  }, [open, authReady, user, isAdmin, t.analytics.loadError]);

  const metrics = useMemo(() => {
    const todayKey = getDateKeyDaysAgo(0);
    const weekThreshold = getDateKeyDaysAgo(6);

    const todayUidSet = new Set<string>();
    const weekUidSet = new Set<string>();
    let todaySessions = 0;

    for (const s of sessions) {
      if (s.dateKey === todayKey) {
        todayUidSet.add(s.uid);
        todaySessions++;
      }
      if (s.dateKey >= weekThreshold) {
        weekUidSet.add(s.uid);
      }
    }

    let totalVisits = 0;
    let arCount = 0;
    let enCount = 0;
    let mobileCount = 0;
    let pwaCount = 0;
    let desktopCount = 0;

    for (const u of users) {
      totalVisits += typeof u.visitCount === 'number' ? u.visitCount : 1;
      if (u.language === 'en') enCount++;
      else arCount++;

      if (u.platform === 'pwa') pwaCount++;
      else if (u.platform === 'desktop') desktopCount++;
      else mobileCount++;
    }

    // Build last 7 days bar data
    const last7Days: {dateKey: string; label: string; count: number}[] = [];
    for (let i = 6; i >= 0; i--) {
      const key = getDateKeyDaysAgo(i);
      const count = sessions.filter((s) => s.dateKey === key).length;
      last7Days.push({
        dateKey: key,
        label: key.slice(5), // MM-DD
        count,
      });
    }
    const maxDayCount = Math.max(1, ...last7Days.map((d) => d.count));

    return {
      totalUsers: users.length,
      activeToday: todayUidSet.size,
      active7Days: weekUidSet.size,
      totalVisits: Math.max(totalVisits, sessions.length),
      todaySessions,
      arCount,
      enCount,
      mobileCount,
      pwaCount,
      desktopCount,
      last7Days,
      maxDayCount,
    };
  }, [users, sessions]);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t.analytics.sheetTitle}
      subtitle={t.analytics.sheetSubtitle}
    >
      {!isAdmin ? (
        <div className="py-8 text-center text-xs text-[#75624C] dark:text-[#B09A7C]">
          {t.analytics.ownerOnlyNotice}
        </div>
      ) : loading ? (
        <div className="py-10 text-center space-y-2">
          <div className="w-8 h-8 rounded-full border-2 border-[#D4A73A] border-t-transparent animate-spin mx-auto" />
          <p className="text-xs text-[#75624C] dark:text-[#B09A7C]">{t.common.loading}</p>
        </div>
      ) : errorMsg ? (
        <div className="py-6 text-center text-xs text-red-500">{errorMsg}</div>
      ) : (
        <div className="space-y-4">
          {/* KPI Summary Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3.5 rounded-2xl bg-[#FFFDF8] dark:bg-[#1A1410] border border-[#D4A73A]/30 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#75624C] dark:text-[#B09A7C]">
                <Users className="w-3.5 h-3.5 text-[#D4A73A]" />
                <span>{t.analytics.totalUsers}</span>
              </div>
              <div className="text-2xl font-extrabold tabular-nums text-[#261C14] dark:text-[#F6ECD6]">
                {metrics.totalUsers}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FFFDF8] dark:bg-[#1A1410] border border-black/8 dark:border-[#F6ECD6]/10 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#75624C] dark:text-[#B09A7C]">
                <Activity className="w-3.5 h-3.5 text-[#D4A73A]" />
                <span>{t.analytics.activeToday}</span>
              </div>
              <div className="text-2xl font-extrabold tabular-nums text-[#D4A73A]">
                {metrics.activeToday}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FFFDF8] dark:bg-[#1A1410] border border-black/8 dark:border-[#F6ECD6]/10 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#75624C] dark:text-[#B09A7C]">
                <Sparkles className="w-3.5 h-3.5 text-[#D4A73A]" />
                <span>{t.analytics.active7Days}</span>
              </div>
              <div className="text-xl font-extrabold tabular-nums">
                {metrics.active7Days}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FFFDF8] dark:bg-[#1A1410] border border-black/8 dark:border-[#F6ECD6]/10 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#75624C] dark:text-[#B09A7C]">
                <BarChart3 className="w-3.5 h-3.5 text-[#D4A73A]" />
                <span>{t.analytics.totalVisits}</span>
              </div>
              <div className="text-xl font-extrabold tabular-nums">
                {metrics.totalVisits}
              </div>
            </div>
          </div>

          {/* 7-Day Visits Bar Chart */}
          <div className="p-3.5 rounded-2xl bg-[#FFFDF8] dark:bg-[#1A1410] border border-black/8 dark:border-[#F6ECD6]/10 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>{t.analytics.last7DaysTitle}</span>
              <span className="text-[11px] font-semibold text-[#75624C] dark:text-[#B09A7C] tabular-nums">
                {t.analytics.todaySessions(metrics.todaySessions)}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5 items-end h-24 pt-2">
              {metrics.last7Days.map((day) => {
                const heightPct = Math.max(8, Math.round((day.count / metrics.maxDayCount) * 100));
                return (
                  <div key={day.dateKey} className="flex flex-col items-center gap-1 h-full justify-end">
                    <span className="text-[10px] font-bold tabular-nums text-[#75624C] dark:text-[#B09A7C]">
                      {day.count}
                    </span>
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className="w-full rounded-t-lg bg-[#D4A73A] transition-all"
                        style={{height: `${heightPct}%`}}
                      />
                    </div>
                    <span className="text-[9.5px] font-latin text-[#75624C] dark:text-[#B09A7C]">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Language & Platform Breakdown */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-2xl bg-[#FFFDF8] dark:bg-[#1A1410] border border-black/8 dark:border-[#F6ECD6]/10 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#75624C] dark:text-[#B09A7C]">
                <Globe className="w-3.5 h-3.5 text-[#D4A73A]" />
                <span>{t.analytics.languagesTitle}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                <span>العربية</span>
                <span className="text-[#D4A73A] font-bold">{metrics.arCount}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold tabular-nums font-latin">
                <span>English</span>
                <span className="text-[#D4A73A] font-bold">{metrics.enCount}</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#FFFDF8] dark:bg-[#1A1410] border border-black/8 dark:border-[#F6ECD6]/10 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#75624C] dark:text-[#B09A7C]">
                <Smartphone className="w-3.5 h-3.5 text-[#D4A73A]" />
                <span>{t.analytics.devicesTitle}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Smartphone className="w-3 h-3" /> {t.analytics.mobileLabel}
                </span>
                <span className="text-[#D4A73A] font-bold">
                  {metrics.mobileCount + metrics.pwaCount}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Monitor className="w-3 h-3" /> {t.analytics.desktopLabel}
                </span>
                <span className="text-[#D4A73A] font-bold">{metrics.desktopCount}</span>
              </div>
            </div>
          </div>

          {/* Recent Active Users List */}
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold text-[#75624C] dark:text-[#B09A7C]">
              {t.analytics.recentUsersTitle} ({users.length})
            </h3>
            {users.length === 0 ? (
              <p className="text-xs text-center py-6 rounded-2xl bg-[#FFFDF8] dark:bg-[#1A1410] text-[#75624C] dark:text-[#B09A7C]">
                {t.analytics.noUsersYet}
              </p>
            ) : (
              <div className="space-y-2">
                {users.map((u) => {
                  const lastSeenMs = u.lastSeenAt?.toMillis?.() || Date.now();
                  return (
                    <div
                      key={u.id}
                      className="p-3 rounded-2xl bg-[#FFFDF8] dark:bg-[#1A1410] border border-black/8 dark:border-[#F6ECD6]/10 flex items-center gap-3"
                    >
                      {u.photoURL ? (
                        <img
                          src={u.photoURL}
                          alt={u.displayName || u.email}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-[#D4A73A]/40 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#D4A73A]/20 text-[#9C7016] dark:text-[#D4A73A] font-extrabold text-sm flex items-center justify-center shrink-0">
                          {(u.displayName || u.email || 'U').slice(0, 1).toUpperCase()}
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold truncate">
                          {u.displayName || u.email}
                        </div>
                        <div className="text-[10.5px] font-latin text-[#75624C] dark:text-[#B09A7C] truncate">
                          {u.email}
                        </div>
                        <div className="mt-1 flex items-center gap-2 flex-wrap text-[10px] text-[#75624C] dark:text-[#B09A7C] tabular-nums">
                          <span className="px-1.5 py-0.5 rounded-md bg-[#D4A73A]/15 text-[#9C7016] dark:text-[#D4A73A] font-bold">
                            {t.analytics.visitsBadge(u.visitCount || 1)}
                          </span>
                          <span>
                            {t.analytics.vaultStats(u.promptsCount || 0, u.projectsCount || 0)}
                          </span>
                          <span className="inline-flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5" />
                            {formatArabicDateTime(lastSeenMs, lang)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </BottomSheet>
  );
};
