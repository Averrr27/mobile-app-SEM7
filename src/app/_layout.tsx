import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';

import { headerOptions } from '../components/headerOptions';
import { DATABASE_NAME, migrateDbIfNeeded } from '../lib/db';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded}>
      <Stack screenOptions={headerOptions}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="chores/form" options={{ presentation: 'modal' }} />
        <Stack.Screen name="completions/form" options={{ presentation: 'modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </SQLiteProvider>
  );
}
