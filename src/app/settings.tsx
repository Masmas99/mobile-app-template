import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { BrandHeader } from '@/components/brand-header';
import { ProfileScreenModal } from '@/components/profile-screen-modal';
import { BottomTabInset, BrandColors, Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { usePopup } from '@/context/popup-context';

export default function SettingsScreen() {
  const { user, refreshUser, logout } = useAuth();
  const { showConfirm } = usePopup();
  const [refreshing, setRefreshing] = useState(false);

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const [profileOpen, setProfileOpen] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshUser();
    } catch {
      // Handled by AuthContext if 401
    } finally {
      setRefreshing(false);
    }
  }, [refreshUser]);

  const handleLogoutPress = () => {
    showConfirm({
      type: 'warning',
      title: 'Keluar',
      message: 'Apakah Anda yakin ingin keluar dari akun ini?',
      confirmText: 'Keluar',
      cancelText: 'Batal',
      destructive: true,
      onConfirm: () => logout(),
    });
  };

  const initial = user?.name?.trim().charAt(0).toUpperCase() ?? 'U';

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={BrandColors.white}
            colors={[BrandColors.primary]}
          />
        }>
        <BrandHeader
          style={styles.headerSpacing}
          contentStyle={styles.headerContent}>
          <Pressable
            onPress={() => setProfileOpen(true)}
            style={({ pressed }) => [
              styles.profileSummaryRow,
              pressed && styles.pressed,
            ]}>
            <View style={styles.avatar}>
              {user?.avatar ? (
                <Image
                  source={{ uri: user.avatar }}
                  style={styles.avatarImage}
                  contentFit="cover"
                  transition={200}
                />
              ) : (
                <Text style={styles.avatarText}>{initial}</Text>
              )}
            </View>
            <View style={styles.profileSummaryText}>
              <Text style={styles.userName} numberOfLines={1}>
                {user?.name ?? 'Pengguna'}
              </Text>
              <Text style={styles.userEmail} numberOfLines={1}>
                {user?.email ?? '-'}
              </Text>
              {user?.role ? (
                <View style={styles.rolePill}>
                  <Text style={styles.rolePillText}>
                    {user.role === 'superadmin' ? 'Superadmin' : 'User'}
                  </Text>
                </View>
              ) : null}
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={BrandColors.textOnPrimaryMuted}
            />
          </Pressable>
        </BrandHeader>

        <View style={styles.body}>
          {/* Bagian Menu Setting */}
          <View style={styles.sectionCard}>
            <Pressable
              onPress={() => setProfileOpen(true)}
              style={({ pressed }) => [
                styles.settingRow,
                styles.settingRowBorder,
                pressed && styles.pressed,
              ]}>
              <View style={styles.settingIconWrap}>
                <Ionicons
                  name="person-outline"
                  size={20}
                  color={BrandColors.primary}
                />
              </View>
              <View style={styles.settingTextGroup}>
                <Text style={styles.settingTitle}>Profile</Text>
                <Text style={styles.settingSubtitle}>
                  Informasi akun & ubah password
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={BrandColors.textMuted}
              />
            </Pressable>

            <View style={styles.settingRow}>
              <View style={styles.settingIconWrap}>
                <Ionicons
                  name="phone-portrait-outline"
                  size={20}
                  color={BrandColors.primary}
                />
              </View>
              <View style={styles.settingTextGroup}>
                <Text style={styles.settingTitle}>Versi Aplikasi</Text>
                <Text style={styles.settingSubtitle}>
                  {Platform.OS === 'ios'
                    ? 'iOS'
                    : Platform.OS === 'android'
                      ? 'Android'
                      : 'Web'}
                </Text>
              </View>
              <View style={styles.versionBadge}>
                <Text style={styles.versionBadgeText}>v{appVersion}</Text>
              </View>
            </View>
          </View>

          {/* Tombol Keluar */}
          <Pressable
            onPress={handleLogoutPress}
            style={({ pressed }) => [
              styles.logoutButton,
              pressed && styles.pressed,
            ]}>
            <Ionicons
              name="log-out-outline"
              size={20}
              color={BrandColors.error}
            />
            <Text style={styles.logoutText}>Keluar</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Halaman Penuh Menu Profile (Informasi Akun + Update Password) */}
      <ProfileScreenModal
        visible={profileOpen}
        onClose={() => setProfileOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BrandColors.primaryTint,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: BottomTabInset + 28,
  },
  headerSpacing: {
    paddingBottom: 34,
  },
  headerContent: {
    paddingTop: 22,
  },
  profileSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: BrandColors.surfaceGlassFocused,
    borderWidth: 2,
    borderColor: BrandColors.borderGlass,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    color: BrandColors.textOnPrimary,
    fontSize: 22,
    fontWeight: '700',
  },
  profileSummaryText: {
    flex: 1,
    gap: 2,
    alignItems: 'flex-start',
  },
  userName: {
    fontSize: 19,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  userEmail: {
    fontSize: 13,
    color: BrandColors.textOnPrimaryMuted,
  },
  rolePill: {
    marginTop: 4,
    backgroundColor: BrandColors.surfaceGlassFocused,
    borderWidth: 1,
    borderColor: BrandColors.borderGlass,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 16,
  },
  sectionCard: {
    backgroundColor: BrandColors.white,
    borderRadius: Radius.lg,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
  },
  settingRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: BrandColors.borderSoft,
  },
  settingIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: BrandColors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTextGroup: {
    flex: 1,
    gap: 2,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.textPrimary,
  },
  settingSubtitle: {
    fontSize: 12,
    color: BrandColors.textSecondary,
  },
  versionBadge: {
    backgroundColor: BrandColors.primaryTint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  versionBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: BrandColors.primary,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: Radius.pill,
    backgroundColor: BrandColors.white,
    borderWidth: 1.5,
    borderColor: BrandColors.errorBorderSoft,
    shadowColor: BrandColors.error,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.error,
  },
  pressed: {
    opacity: 0.8,
  },
});
