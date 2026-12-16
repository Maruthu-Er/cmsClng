import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  clearToken,
  getToken,
  onUnauthorized,
  setToken as persistToken,
} from '../api/client.js';
import {
  decodeToken,
  isTokenExpired,
  login as apiLogin,
} from '../api/auth.js';

const AuthContext = createContext({
  token: null,
  user: null,
  isAuthenticated: false,
  login: async () => {},
  logout: () => {},
});

function getInitialAuthState() {
  const existingToken = getToken();
  if (!existingToken || isTokenExpired(existingToken)) {
    if (existingToken) {
      clearToken();
    }
    return { token: null, user: null };
  }
  const decoded = decodeToken(existingToken);
  if (!decoded) {
    clearToken();
    return { token: null, user: null };
  }
  return { token: existingToken, user: decoded };
}

export function AuthProvider({ children }) {
  const [{ token, user }, setAuthState] = useState(getInitialAuthState);

  const logout = useCallback(() => {
    clearToken();
    setAuthState({ token: null, user: null });
  }, []);

  useEffect(() => {
    const unsubscribe = onUnauthorized(() => {
      setAuthState({ token: null, user: null });
    });
    return unsubscribe;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const result = await apiLogin({ email, password });
    const nextToken = result?.token;
    if (!nextToken) {
      throw new Error('Authentication failed: missing token');
    }
    const decodedUser = decodeToken(nextToken);
    persistToken(nextToken);
    setAuthState({ token: nextToken, user: decodedUser });
    return { token: nextToken, user: decodedUser };
  }, []);

  const isAuthenticated = Boolean(token && user && !isTokenExpired(token));

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated,
      login,
      logout,
    }),
    [token, user, isAuthenticated, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export { AuthContext };
export default AuthContext;
