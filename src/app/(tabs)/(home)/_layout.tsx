import { Stack } from 'expo-router';

import { headerOptions } from '../../../components/headerOptions';

export default function HomeLayout() {
  return <Stack screenOptions={headerOptions} />;
}
