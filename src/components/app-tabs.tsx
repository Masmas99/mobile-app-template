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

      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>Setting</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'gearshape', selected: 'gearshape.fill' }}
          md="settings"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
