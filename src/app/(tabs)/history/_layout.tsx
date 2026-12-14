import { Stack } from 'expo-router';

import { headerOptions } from '../../../components/headerOptions';

export default function HistoryLayout() {
  return <Stack screenOptions={headerOptions} />;
}
