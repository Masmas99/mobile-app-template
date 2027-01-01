import { NativeTabs } from 'expo-router/native-tabs';

import { BrandColors } from '@/constants/theme';

export default function AppTabs() {
  return (
    <NativeTabs
      backgroundColor={BrandColors.white}
      indicatorColor={BrandColors.primaryLight}
      iconColor={{
        default: BrandColors.textMuted,
        selected: BrandColors.primary,
      }}
      labelStyle={{
        default: { color: BrandColors.textMuted, fontWeight: '500' },
        selected: { color: BrandColors.primary, fontWeight: '700' },
      }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'house', selected: 'house.fill' }}
          md="home"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'person', selected: 'person.fill' }}
          md="person"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
