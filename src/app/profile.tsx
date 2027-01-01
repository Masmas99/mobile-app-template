import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { BrandHeader } from '@/components/brand-header';
import { BottomTabInset, BrandColors, Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';

export default function ProfileScreen() {
  const { user, refreshUser, logout } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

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
    Alert.alert('Keluar', 'Apakah Anda yakin ingin keluar dari akun ini?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: () => logout() },
    ]);
  };

  const initial = user?.name?.trim().charAt(0).toUpperCase() ?? 'U';
  const joinedDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '-';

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
          <Text style={styles.headerTitle}>Profile</Text>

          <View style={styles.profileHero}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <Text style={styles.userName}>{user?.name ?? 'Pengguna'}</Text>
            <Text style={styles.userEmail}>{user?.email ?? '-'}</Text>
          </View>
        </BrandHeader>

        <View style={styles.body}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Informasi Akun</Text>
            <InfoRow label="ID Pengguna" value={user ? `#${user.id}` : '-'} />
            <InfoRow label="Nama Lengkap" value={user?.name ?? '-'} />
            <InfoRow label="Email" value={user?.email ?? '-'} />
            <InfoRow
              label="Status Email"
              value={user?.email_verified_at ? 'Terverifikasi' : 'Aktif'}
            />
            <InfoRow label="Bergabung Sejak" value={joinedDate} isLast />
          </View>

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
    </View>
  );
}

function InfoRow({
  label,
  value,
  isLast = false,
}: {
  label: string;
  value: string;
  isLast?: boolean;
}) {
  return (
    <View style={[styles.infoRow, !isLast && styles.infoRowBorder]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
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
    paddingBottom: 42,
  },
  headerContent: {
    paddingTop: 14,
    gap: 18,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
    textAlign: 'center',
  },
  profileHero: {
    alignItems: 'center',
    gap: 6,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: BrandColors.surfaceGlassFocused,
    borderWidth: 2,
    borderColor: BrandColors.borderGlass,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  avatarText: {
    color: BrandColors.textOnPrimary,
    fontSize: 30,
    fontWeight: '700',
  },
  userName: {
    fontSize: 21,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  userEmail: {
    fontSize: 13,
    color: BrandColors.textOnPrimaryMuted,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 16,
  },
  card: {
    backgroundColor: BrandColors.white,
    borderRadius: Radius.lg,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 6,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.textPrimary,
    marginBottom: 6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    gap: 12,
  },
  infoRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: BrandColors.borderSoft,
  },
  infoLabel: {
    fontSize: 13,
    color: BrandColors.textSecondary,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: BrandColors.textPrimary,
    flexShrink: 1,
    textAlign: 'right',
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
