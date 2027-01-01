import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BrandHeader } from '@/components/brand-header';
import { BottomTabInset, BrandColors, Radius } from '@/constants/theme';

export default function AboutScreen() {
  const appName = Constants.expoConfig?.name ?? 'Rumitech';
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const platformLabel =
    Platform.OS === 'ios'
      ? 'iOS'
      : Platform.OS === 'android'
        ? 'Android'
        : 'Web';

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <BrandHeader
          style={styles.headerSpacing}
          contentStyle={styles.headerContent}>
          <View style={styles.hero}>
            <View style={styles.logoWrap}>
              <Image
                source={require('@/assets/images/app-logo.webp')}
                style={styles.logo}
                contentFit="contain"
              />
            </View>
            <Text style={styles.appName}>{appName}</Text>
            <View style={styles.versionPill}>
              <Text style={styles.versionPillText}>Versi {appVersion}</Text>
            </View>
          </View>
        </BrandHeader>

        <View style={styles.body}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Tentang Aplikasi</Text>
            <Text style={styles.description}>
              Rumitech adalah aplikasi mobile lintas platform berbasis React
              Native & Expo untuk pengelolaan akun, informasi banner, dan
              layanan pengguna secara cepat, aman, dan modern.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Informasi Sistem</Text>
            <InfoRow label="Nama Aplikasi" value={appName} />
            <InfoRow label="Versi" value={`v${appVersion}`} />
            <InfoRow label="Platform" value={platformLabel} />
            <InfoRow label="Teknologi" value="React Native & Expo" isLast />
          </View>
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
    paddingBottom: BottomTabInset + 36,
  },
  headerSpacing: {
    paddingBottom: 34,
  },
  headerContent: {
    paddingTop: 22,
  },
  hero: {
    alignItems: 'center',
    gap: 8,
  },
  logoWrap: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: BrandColors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 6,
  },
  logo: {
    width: 74,
    height: 74,
    borderRadius: 37,
  },
  appName: {
    fontSize: 21,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
    marginTop: 2,
  },
  versionPill: {
    backgroundColor: BrandColors.surfaceGlassFocused,
    borderWidth: 1,
    borderColor: BrandColors.borderGlass,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  versionPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 16,
  },
  card: {
    backgroundColor: BrandColors.white,
    borderRadius: Radius.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
    gap: 6,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.textPrimary,
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    lineHeight: 21,
    color: BrandColors.textSecondary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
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
});
