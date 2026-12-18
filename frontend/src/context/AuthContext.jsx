import { createContext, useCallback, useEffect, useState } from 'react';
import { TOKEN_STORAGE_KEY, UNAUTHORIZED_EVENT } from '../services/apiClient';
import { authService } from '../services/authService';
import { notificationService } from '../services/notificationService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState('');

  const refreshUnreadCount = useCallback(async () => {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const data = await notificationService.getUnreadCount();
      setUnreadNotifications(data?.unreadCount ?? 0);
    } catch {
      // Ignore notification badge errors during background refresh
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setUser(null);
      setUnreadNotifications(0);
      setLoading(false);
      return;
    }
    try {
      const profile = await authService.getMe();
      setUser(profile);
      await refreshUnreadCount();
    } catch {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      setUser(null);
      setUnreadNotifications(0);
    } finally {
      setLoading(false);
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const handleUnauthorized = () => {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      setUser(null);
      setUnreadNotifications(0);
      setSessionExpiredMessage('Your session has expired. Please log in again.');
    };
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const login = async (credentials, expectedRole = null) => {
    const data = await authService.login(credentials);
    const actualRole = data?.user?.role;

    if (expectedRole && actualRole !== expectedRole) {
      const message =
        expectedRole === 'COORDINATOR' && actualRole === 'MEMBER'
          ? 'This account is registered as a Member/Prosumer. Please use Member Sign In.'
          : expectedRole === 'MEMBER' && actualRole === 'COORDINATOR'
            ? 'This account is registered as a Cooperative Coordinator. Please use Coordinator Sign In.'
            : 'This account cannot sign in through this portal.';

      const portalError = new Error(message);
      portalError.isPortalMismatch = true;
      portalError.actualRole = actualRole;
      throw portalError;
    }

    sessionStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setSessionExpiredMessage('');
    setUnreadNotifications(0);
    setUser(data.user);
    await refreshUnreadCount();
    return data.user;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    sessionStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setSessionExpiredMessage('');
    setUser(data.user);
    setUnreadNotifications(0);
    return data.user;
  };

  const logout = () => {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
    setUnreadNotifications(0);
    setSessionExpiredMessage('');
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    isCoordinator: user?.role === 'COORDINATOR',
    isMember: user?.role === 'MEMBER',
    unreadNotifications,
    sessionExpiredMessage,
    clearSessionExpiredMessage: () => setSessionExpiredMessage(''),
    login,
    register,
    logout,
    refreshProfile,
    refreshUnreadCount
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
