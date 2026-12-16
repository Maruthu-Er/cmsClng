import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { getSites } from '../api/sites.js';
import { useAuth } from './AuthContext.jsx';

const SiteContext = createContext({
  sites: [],
  selectedSiteId: null,
  setSelectedSiteId: () => {},
  selectedSite: null,
  loadingSites: false,
  sitesError: null,
  refreshSites: async () => {},
});

export function SiteProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [sites, setSites] = useState([]);
  const [selectedSiteId, setSelectedSiteId] = useState(null);
  const [loadingSites, setLoadingSites] = useState(false);
  const [sitesError, setSitesError] = useState(null);

  const refreshSites = useCallback(async () => {
    if (!isAuthenticated) {
      setSites([]);
      setSelectedSiteId(null);
      setSitesError(null);
      setLoadingSites(false);
      return [];
    }

    setLoadingSites(true);
    setSitesError(null);
    try {
      const data = await getSites();
      const siteList = Array.isArray(data) ? data : [];
      setSites(siteList);
      setSelectedSiteId((prev) => {
        if (prev && siteList.some((site) => site.siteId === prev)) {
          return prev;
        }
        return siteList[0]?.siteId ?? null;
      });
      return siteList;
    } catch (error) {
      setSitesError(error?.message || 'Failed to load sites');
      return [];
    } finally {
      setLoadingSites(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!isAuthenticated) {
        setSites([]);
        setSelectedSiteId(null);
        setSitesError(null);
        setLoadingSites(false);
        return;
      }

      setLoadingSites(true);
      setSitesError(null);
      try {
        const data = await getSites();
        if (!active) return;
        const siteList = Array.isArray(data) ? data : [];
        setSites(siteList);
        setSelectedSiteId((prev) => {
          if (prev && siteList.some((site) => site.siteId === prev)) {
            return prev;
          }
          return siteList[0]?.siteId ?? null;
        });
      } catch (error) {
        if (!active) return;
        setSitesError(error?.message || 'Failed to load sites');
      } finally {
        if (active) {
          setLoadingSites(false);
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const selectedSite = useMemo(
    () => sites.find((site) => site.siteId === selectedSiteId) ?? null,
    [sites, selectedSiteId]
  );

  const value = useMemo(
    () => ({
      sites,
      selectedSiteId,
      setSelectedSiteId,
      selectedSite,
      loadingSites,
      sitesError,
      refreshSites,
    }),
    [sites, selectedSiteId, selectedSite, loadingSites, sitesError, refreshSites]
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const context = useContext(SiteContext);
  if (!context) {
    throw new Error('useSite must be used within a SiteProvider');
  }
  return context;
}

export { SiteContext };
export default SiteContext;
