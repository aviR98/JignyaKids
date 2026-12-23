import { Tabs } from 'expo-router';

import { ClayTabBar } from '@/components/clay-tab-bar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={() => <ClayTabBar />}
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
