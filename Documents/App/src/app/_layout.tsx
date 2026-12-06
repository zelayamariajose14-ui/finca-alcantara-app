import React, { useEffect } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { Slot, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { COLORS } from '../constants/theme';
import { AuthProvider, useAuth } from '../hooks/useAuth';

function AuthGate() {
  const { session, loading } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/welcome');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [session, loading, segments]);

  if (loading) {
    return (
      <View style={styles.splash}>
        <Image source={require('../assets/logo.jpg')} style={styles.splashLogo} />
        <Text style={styles.splashTitle}>Finca Alcántara</Text>
        <Text style={styles.splashSub}>Cargando tu finca...</Text>
        <ActivityIndicator
          size="large"
          color={COLORS.lightGreen}
          style={styles.spinner}
        />
      </View>
    );
  }

  return <Slot />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <AuthGate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: COLORS.darkGreen,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  splashLogo: {
    width: 96,
    height: 96,
    borderRadius: 48,
    marginBottom: 16,
  },
  splashTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.white,
  },
  splashSub: {
    fontSize: 14,
    color: COLORS.lightGreen,
    marginTop: 4,
  },
  spinner: {
    marginTop: 22,
  },
});
