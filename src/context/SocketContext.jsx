import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createSocket } from '../api/socket.js';
import { useAuth } from './AuthContext.jsx';
import { useSite } from './SiteContext.jsx';

const MAX_ALERTS = 50;
const EMPTY_GENDER_COUNT = Object.freeze({ male: 0, female: 0 });
const EMPTY_ZONE_OCCUPANCY = Object.freeze({});

const SocketContext = createContext({
  connected: false,
  liveOccupancy: null,
  zoneOccupancy: EMPTY_ZONE_OCCUPANCY,
  genderCount: EMPTY_GENDER_COUNT,
  alerts: [],
  unreadCount: 0,
  markAllRead: () => {},
  clearAlerts: () => {},
  dismissAlert: () => {},
});

export function SocketProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const { selectedSiteId } = useSite();

  const [connected, setConnected] = useState(false);
  const [occupancyBySite, setOccupancyBySite] = useState({});
  const [alertsBySite, setAlertsBySite] = useState({});
  const [unreadBySite, setUnreadBySite] = useState({});

  const selectedSiteIdRef = useRef(selectedSiteId);
  selectedSiteIdRef.current = selectedSiteId;
  const seenEventIdsRef = useRef(new Set());

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setConnected(false);
      setOccupancyBySite({});
      setAlertsBySite({});
      setUnreadBySite({});
      seenEventIdsRef.current.clear();
      return undefined;
    }

    const socket = createSocket(token);
    if (!socket) {
      setConnected(false);
      return undefined;
    }

    const handleConnect = () => {
      setConnected(true);
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleConnectError = () => {
      setConnected(false);
    };

    const handleLiveOccupancy = (payload) => {
      if (!payload || !payload.siteId) {
        return;
      }
      const { siteId, siteOccupancy, zoneId, zoneOccupancy, genderCount } = payload;

      setOccupancyBySite((prev) => {
        const current = prev[siteId] || {
          liveOccupancy: null,
          zoneOccupancy: {},
          genderCount: EMPTY_GENDER_COUNT,
        };

        const nextZoneOccupancy =
          zoneId && typeof zoneOccupancy === 'number'
            ? { ...current.zoneOccupancy, [zoneId]: zoneOccupancy }
            : current.zoneOccupancy;

        const nextGenderCount = genderCount
          ? {
              male: genderCount.male ?? current.genderCount.male,
              female: genderCount.female ?? current.genderCount.female,
            }
          : current.genderCount;

        return {
          ...prev,
          [siteId]: {
            liveOccupancy:
              typeof siteOccupancy === 'number'
                ? siteOccupancy
                : current.liveOccupancy,
            zoneOccupancy: nextZoneOccupancy,
            genderCount: nextGenderCount,
          },
        };
      });
    };

    const handleAlertEvent = (payload) => {
      if (!payload) {
        return;
      }
      const targetSiteId = payload.siteId || '__global__';
      const normalizedAlert = {
        ...payload,
        direction: payload.direction || payload.type || 'entry',
      };

      if (normalizedAlert.eventId) {
        if (seenEventIdsRef.current.has(normalizedAlert.eventId)) {
          return;
        }
        seenEventIdsRef.current.add(normalizedAlert.eventId);
        if (seenEventIdsRef.current.size > 500) {
          const firstKey = seenEventIdsRef.current.values().next().value;
          seenEventIdsRef.current.delete(firstKey);
        }
      }

      setAlertsBySite((prev) => {
        const existing = prev[targetSiteId] || [];
        const nextList = [normalizedAlert, ...existing].slice(0, MAX_ALERTS);
        return {
          ...prev,
          [targetSiteId]: nextList,
        };
      });

      setUnreadBySite((prev) => ({
        ...prev,
        [targetSiteId]: (prev[targetSiteId] || 0) + 1,
      }));
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('live_occupancy', handleLiveOccupancy);
    socket.on('alert', handleAlertEvent);
    socket.on('sim:event', handleAlertEvent);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('live_occupancy', handleLiveOccupancy);
      socket.off('alert', handleAlertEvent);
      socket.off('sim:event', handleAlertEvent);
      socket.disconnect();
      setConnected(false);
    };
  }, [isAuthenticated, token]);

  const markAllRead = useCallback(() => {
    const key = selectedSiteIdRef.current || '__global__';
    setUnreadBySite((prev) => {
      if (!prev[key]) {
        return prev;
      }
      return {
        ...prev,
        [key]: 0,
      };
    });
  }, []);

  const clearAlerts = useCallback(() => {
    const key = selectedSiteIdRef.current || '__global__';
    setAlertsBySite((prev) => ({
      ...prev,
      [key]: [],
    }));
    setUnreadBySite((prev) => ({
      ...prev,
      [key]: 0,
    }));
  }, []);

  const dismissAlert = useCallback((alertId) => {
    if (alertId === undefined || alertId === null) return;
    const key = selectedSiteIdRef.current || '__global__';
    setAlertsBySite((prev) => {
      const list = prev[key] || [];
      return {
        ...prev,
        [key]: list.filter(
          (item) => item.id !== alertId && item.eventId !== alertId
        ),
      };
    });
  }, []);

  const currentSiteKey = selectedSiteId || '__global__';
  const currentOccupancy = selectedSiteId ? occupancyBySite[selectedSiteId] : null;
  const currentAlerts = alertsBySite[currentSiteKey] || [];
  const currentUnread = unreadBySite[currentSiteKey] || 0;

  const value = useMemo(
    () => ({
      connected,
      liveOccupancy: currentOccupancy?.liveOccupancy ?? null,
      zoneOccupancy: currentOccupancy?.zoneOccupancy ?? EMPTY_ZONE_OCCUPANCY,
      genderCount: currentOccupancy?.genderCount ?? EMPTY_GENDER_COUNT,
      alerts: currentAlerts,
      unreadCount: currentUnread,
      markAllRead,
      clearAlerts,
      dismissAlert,
    }),
    [
      connected,
      currentOccupancy,
      currentAlerts,
      currentUnread,
      markAllRead,
      clearAlerts,
      dismissAlert,
    ]
  );

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}

export { SocketContext };
export default SocketContext;
