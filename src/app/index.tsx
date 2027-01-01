import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import {
  type ComponentRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AdsManagerModal } from '@/components/ads-manager-modal';
import { BrandHeader } from '@/components/brand-header';
import { UsersManagerModal } from '@/components/users-manager-modal';
import { BottomTabInset, BrandColors, Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { listActiveAds, type Ad } from '@/lib/api';

const AUTO_SLIDE_MS = 4000;

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat Pagi';
  if (hour < 15) return 'Selamat Siang';
  if (hour < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

export default function DashboardScreen() {
  const { user, hasPermission } = useAuth();
  const initial = user?.name?.trim().charAt(0).toUpperCase() ?? 'U';
  const canManageUsers = hasPermission('users.view');
  const canManageAds = hasPermission('ads.view');
  const hasMainMenu = canManageUsers || canManageAds;

  const carouselRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [ads, setAds] = useState<Ad[]>([]);
  const [adsLoading, setAdsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [sliderWidth, setSliderWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const [usersModalVisible, setUsersModalVisible] = useState(false);
  const [adsModalVisible, setAdsModalVisible] = useState(false);

  const fetchActiveAds = useCallback(async () => {
    try {
      const res = await listActiveAds();
      const nextAds = res.data ?? [];
      setAds(nextAds);
      setActiveIndex(0);
      carouselRef.current?.scrollTo({ x: 0, animated: false });
    } catch {
      // Keep existing slides if offline
    } finally {
      setAdsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActiveAds();
  }, [fetchActiveAds]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchActiveAds();
    setRefreshing(false);
  }, [fetchActiveAds]);

  useEffect(() => {
    if (sliderWidth === 0 || isDragging || ads.length <= 1) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % ads.length;
        carouselRef.current?.scrollTo({
          x: next * sliderWidth,
          animated: true,
        });
        return next;
      });
    }, AUTO_SLIDE_MS);

    return () => clearInterval(timer);
  }, [sliderWidth, isDragging, ads.length]);

  const handleSliderLayout = (e: LayoutChangeEvent) => {
    const width = Math.round(e.nativeEvent.layout.width);
    if (width > 0 && width !== sliderWidth) {
      setSliderWidth(width);
    }
  };

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIsDragging(false);
    if (sliderWidth <= 0 || ads.length === 0) return;
    const index = Math.round(e.nativeEvent.contentOffset.x / sliderWidth);
    const clamped = Math.max(0, Math.min(index, ads.length - 1));
    setActiveIndex(clamped);
  };

  const goToSlide = (index: number) => {
    setActiveIndex(index);
    if (sliderWidth > 0) {
      carouselRef.current?.scrollTo({
        x: index * sliderWidth,
        animated: true,
      });
    }
  };

  const handleAdPress = (ad: Ad) => {
    if (ad.link) {
      void WebBrowser.openBrowserAsync(ad.link);
    }
  };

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
        {/* Header Gradasi Biru (Design System) */}
        <BrandHeader style={styles.headerSpacing}>
          <View style={styles.userRow}>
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
            <View style={styles.userTextGroup}>
              <Text style={styles.greetingText}>{getGreeting()},</Text>
              <Text style={styles.userName} numberOfLines={1}>
                {user?.name ?? 'Pengguna'}
              </Text>
              {user?.role ? (
                <View style={styles.rolePill}>
                  <Text style={styles.rolePillText}>
                    {user.role === 'superadmin' ? 'Superadmin' : 'User'}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </BrandHeader>

        {/* Konten Beranda */}
        <View style={styles.body}>
          {/* Banner Iklan Aktif dari GET /api/ads/active */}
          {adsLoading ? (
            <View style={styles.bannerPlaceholder}>
              <ActivityIndicator color={BrandColors.primary} />
            </View>
          ) : ads.length > 0 ? (
            <View style={styles.newsSection}>
              <View style={styles.carouselFrame} onLayout={handleSliderLayout}>
                {sliderWidth > 0 ? (
                  <ScrollView
                    ref={carouselRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    decelerationRate="fast"
                    onScrollBeginDrag={() => setIsDragging(true)}
                    onMomentumScrollEnd={handleMomentumEnd}>
                    {ads.map((item) => (
                      <Pressable
                        key={item.id}
                        onPress={() => handleAdPress(item)}
                        disabled={!item.link}
                        style={[styles.slideWrap, { width: sliderWidth }]}>
                        <View style={styles.newsCard}>
                          <Image
                            source={{ uri: item.image }}
                            style={StyleSheet.absoluteFill}
                            contentFit="cover"
                            transition={250}
                          />
                          <LinearGradient
                            colors={
                              item.title || item.summary
                                ? [
                                    'rgba(15, 23, 42, 0.18)',
                                    'rgba(15, 23, 42, 0.72)',
                                  ]
                                : [
                                    'rgba(15, 23, 42, 0.25)',
                                    'rgba(15, 23, 42, 0.04)',
                                  ]
                            }
                            start={{ x: 0, y: 0 }}
                            end={{ x: 0, y: 1 }}
                            style={StyleSheet.absoluteFill}
                          />

                          <View style={styles.newsTopRow}>
                            <View style={styles.categoryBadge}>
                              <Text style={styles.categoryText}>
                                {item.category}
                              </Text>
                            </View>
                            <View style={styles.newsDateRow}>
                              <Ionicons
                                name="time-outline"
                                size={12}
                                color={BrandColors.textOnPrimaryMuted}
                              />
                              <Text style={styles.newsDate}>{item.date}</Text>
                            </View>
                          </View>

                          {item.title || item.summary ? (
                            <View style={styles.newsTextBlock}>
                              {item.title ? (
                                <Text
                                  style={styles.newsTitle}
                                  numberOfLines={1}>
                                  {item.title}
                                </Text>
                              ) : null}
                              {item.summary ? (
                                <Text
                                  style={styles.newsSummary}
                                  numberOfLines={2}>
                                  {item.summary}
                                </Text>
                              ) : null}
                            </View>
                          ) : null}
                        </View>
                      </Pressable>
                    ))}
                  </ScrollView>
                ) : null}
              </View>

              {ads.length > 1 ? (
                <View style={styles.dotsRow}>
                  {ads.map((item, idx) => {
                    const active = idx === activeIndex;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => goToSlide(idx)}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={`Banner slide ${idx + 1}`}>
                        <View
                          style={[styles.dot, active && styles.dotActive]}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Menu Utama (hanya tampil jika ada menu yang dapat diakses) */}
          {hasMainMenu ? (
            <View style={styles.menuSection}>
              <Text style={styles.menuSectionTitle}>Menu Utama</Text>
              <View style={styles.menuGrid}>
                {canManageUsers ? (
                  <Pressable
                    onPress={() => setUsersModalVisible(true)}
                    style={({ pressed }) => [
                      styles.menuItem,
                      pressed && styles.pressed,
                    ]}>
                    <View style={styles.menuIconWrap}>
                      <Image
                        source={require('@/assets/images/icon-users.webp')}
                        style={styles.menuIconImage}
                        contentFit="cover"
                      />
                    </View>
                    <Text style={styles.menuItemLabel} numberOfLines={2}>
                      Kelola Pengguna
                    </Text>
                  </Pressable>
                ) : null}

                {canManageAds ? (
                  <Pressable
                    onPress={() => setAdsModalVisible(true)}
                    style={({ pressed }) => [
                      styles.menuItem,
                      pressed && styles.pressed,
                    ]}>
                    <View style={styles.menuIconWrap}>
                      <Image
                        source={require('@/assets/images/icon-ads.webp')}
                        style={styles.menuIconImage}
                        contentFit="cover"
                      />
                    </View>
                    <Text style={styles.menuItemLabel} numberOfLines={2}>
                      Kelola Iklan
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {canManageUsers ? (
        <UsersManagerModal
          visible={usersModalVisible}
          onClose={() => setUsersModalVisible(false)}
        />
      ) : null}

      {canManageAds ? (
        <AdsManagerModal
          visible={adsModalVisible}
          onClose={() => setAdsModalVisible(false)}
          onChanged={fetchActiveAds}
        />
      ) : null}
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
    paddingBottom: 28,
  },
  userRow: {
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
  userTextGroup: {
    flex: 1,
    gap: 3,
    alignItems: 'flex-start',
  },
  greetingText: {
    fontSize: 13,
    color: BrandColors.textOnPrimaryMuted,
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  rolePill: {
    marginTop: 3,
    backgroundColor: BrandColors.surfaceGlassFocused,
    borderWidth: 1,
    borderColor: BrandColors.borderGlass,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  rolePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 18,
  },
  bannerPlaceholder: {
    height: 152,
    borderRadius: Radius.md + 4,
    backgroundColor: BrandColors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
  },
  newsSection: {
    gap: 10,
  },
  carouselFrame: {
    width: '100%',
    borderRadius: Radius.md + 4,
    overflow: 'hidden',
    backgroundColor: BrandColors.primaryLight,
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 5,
  },
  slideWrap: {
    overflow: 'hidden',
  },
  newsCard: {
    height: 152,
    paddingHorizontal: 16,
    paddingVertical: 14,
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
  },
  newsTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryBadge: {
    backgroundColor: 'rgba(46, 116, 250, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  newsDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  newsTextBlock: {
    gap: 3,
  },
  newsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
    lineHeight: 20,
  },
  newsSummary: {
    fontSize: 12,
    color: BrandColors.textOnPrimaryMuted,
    lineHeight: 16,
  },
  newsDate: {
    fontSize: 11,
    fontWeight: '500',
    color: BrandColors.textOnPrimaryMuted,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: BrandColors.primaryLight,
  },
  dotActive: {
    width: 22,
    backgroundColor: BrandColors.primary,
  },
  menuSection: {
    gap: 14,
  },
  menuSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: BrandColors.textPrimary,
    marginLeft: 2,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 18,
  },
  menuItem: {
    width: '25%',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  menuIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: BrandColors.white,
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 5,
  },
  menuIconImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  menuItemLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandColors.textPrimary,
    textAlign: 'center',
    lineHeight: 16,
  },
  pressed: {
    opacity: 0.8,
  },
});
