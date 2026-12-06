export const APP_ROUTES = {
  welcome: '/(auth)/welcome',
  login: '/(auth)/login',
  register: '/(auth)/register',
  forgotPassword: '/(auth)/forgot-password',
  dashboard: '/(tabs)/index',
  workers: '/(tabs)/workers',
  attendance: '/(tabs)/attendance',
  production: '/(tabs)/production',
  reports: '/(tabs)/reports',
  settings: '/(tabs)/settings',
} as const;
