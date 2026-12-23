import { Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';

import { ClayTabBar } from '@/components/clay-tab-bar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={({ descriptors, state }) => {
        const focusedKey = state.routes[state.index]?.key;
        const tabBarStyle = focusedKey
          ? StyleSheet.flatten(descriptors[focusedKey]?.options.tabBarStyle)
          : undefined;
        if (tabBarStyle?.display === 'none') {
          return null;
        }
        return <ClayTabBar />;
      }}
      screenOptions={{
        headerShown: false,
        animation: 'none', // Per expo-animation: tab switches never slide.
      }}
    >
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="nest" options={{ href: null }} />
      <Tabs.Screen name="map" options={{ title: 'Play Map' }} />
      <Tabs.Screen name="pet-room" options={{ title: 'Pet Room' }} />
      <Tabs.Screen name="quests" options={{ title: 'Quests' }} />
    </Tabs>
  );
}
