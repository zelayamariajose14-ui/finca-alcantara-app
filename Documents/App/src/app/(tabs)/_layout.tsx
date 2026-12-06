import React from 'react';
import { Text } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../../constants/theme';

function TabLabel({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.72}
      style={{
        fontSize: 10.5,
        fontWeight: focused ? '800' : '600',
        color: focused ? COLORS.darkGreen : COLORS.textMuted,
        marginTop: 1,
      }}
    >
      {label}
    </Text>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.darkGreen,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 58 + bottomPadding,
          paddingTop: 6,
          paddingBottom: bottomPadding,
        },
        tabBarItemStyle: {
          paddingHorizontal: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Inicio',
          tabBarLabel: ({ focused }) => <TabLabel label="Inicio" focused={focused} />,
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={22}
              color={focused ? COLORS.darkGreen : COLORS.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="workers"
        options={{
          title: 'Trabajadores',
          tabBarLabel: ({ focused }) => (
            <TabLabel label="Trabajadores" focused={focused} />
          ),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'people' : 'people-outline'}
              size={22}
              color={focused ? COLORS.darkGreen : COLORS.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          title: 'Asistencia',
          tabBarLabel: ({ focused }) => (
            <TabLabel label="Asistencia" focused={focused} />
          ),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'checkbox' : 'checkbox-outline'}
              size={22}
              color={focused ? COLORS.darkGreen : COLORS.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="production"
        options={{
          title: 'Producción',
          tabBarLabel: ({ focused }) => (
            <TabLabel label="Producción" focused={focused} />
          ),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'leaf' : 'leaf-outline'}
              size={22}
              color={focused ? COLORS.darkGreen : COLORS.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Reportes',
          tabBarLabel: ({ focused }) => (
            <TabLabel label="Reportes" focused={focused} />
          ),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'bar-chart' : 'bar-chart-outline'}
              size={22}
              color={focused ? COLORS.darkGreen : COLORS.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Ajustes',
          tabBarLabel: ({ focused }) => <TabLabel label="Ajustes" focused={focused} />,
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'settings' : 'settings-outline'}
              size={22}
              color={focused ? COLORS.darkGreen : COLORS.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}
