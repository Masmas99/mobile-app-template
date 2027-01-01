import { Ionicons } from '@expo/vector-icons';
import {
  TabList,
  Tabs,
  TabSlot,
  TabTrigger,
  type TabListProps,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandColors, Radius } from '@/constants/theme';

export default function AppTabs() {
  return (
    <Tabs style={styles.container}>
      <TabSlot style={styles.slot} />

      <TabList asChild>
        <FloatingTabBar>
          <TabTrigger name="index" href="/" asChild>
            <FloatingTabButton
              label="Home"
              icon="home-outline"
              activeIcon="home"
            />
          </TabTrigger>

          <TabTrigger name="about" href="/about" asChild>
            <FloatingTabButton
              label="Tentang Aplikasi"
              icon="information-circle-outline"
              activeIcon="information-circle"
            />
          </TabTrigger>

          <TabTrigger name="settings" href="/settings" asChild>
            <FloatingTabButton
              label="Setting"
              icon="settings-outline"
              activeIcon="settings"
            />
          </TabTrigger>
        </FloatingTabBar>
      </TabList>
    </Tabs>
  );
}

function FloatingTabBar({ children, style, ...props }: TabListProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      {...props}
      style={[
        styles.pillBar,
        { bottom: Math.max(insets.bottom, 12) + 8 },
        style,
      ]}>
      {children}
    </View>
  );
}

type FloatingTabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
  };

function FloatingTabButton({
  isFocused,
  label,
  icon,
  activeIcon,
  ...props
}: FloatingTabButtonProps) {
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.tabButton,
        isFocused && styles.tabButtonActive,
        pressed && styles.pressed,
      ]}>
      <Ionicons
        name={isFocused ? activeIcon : icon}
        size={22}
        color={isFocused ? BrandColors.primary : BrandColors.textMuted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  slot: {
    flex: 1,
  },
  pillBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 100,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 6,
    borderRadius: Radius.full,
    backgroundColor: BrandColors.white,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 14,
  },
  tabButton: {
    flex: 1,
    height: '100%',
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabButtonActive: {
    backgroundColor: BrandColors.primaryLight,
  },
  pressed: {
    opacity: 0.78,
  },
});
