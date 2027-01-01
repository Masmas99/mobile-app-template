import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BrandHeader } from '@/components/brand-header';
import { BottomTabInset, BrandColors, Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';

interface NewsSlide {
  id: string;
  category: string;
  title: string;
  summary: string;
  date: string;
  image: string;
}

const NEWS_SLIDES: NewsSlide[] = [
  {
    id: '1',
    category: 'Pengumuman',
    title: 'Pembaruan Sistem Aplikasi Versi Terbaru',
    summary:
      'Nikmati performa lebih cepat dan tampilan baru yang lebih nyaman digunakan.',
    date: 'Hari ini',
    image:
      'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: '2',
    category: 'Info Terbaru',
    title: 'Jadwal Pemeliharaan Server Terjadwal',
    summary:
      'Pemeliharaan rutin dilakukan di luar jam sibuk untuk menjaga kestabilan layanan.',
    date: '1 Jan 2027',
    image:
      'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: '3',
    category: 'Tips',
    title: 'Jaga Keamanan Akun Anda Secara Berkala',
    summary:
      'Pastikan password Anda kuat dan jangan bagikan kredensial kepada pihak lain.',
    date: '31 Des 2026',
    image:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: '4',
    category: 'Berita',
    title: 'Fitur Baru Akan Segera Hadir di Aplikasi',
    summary:
      'Kami terus mengembangkan fitur baru sesuai kebutuhan Anda. Nantikan pembaruannya.',
    date: '30 Des 2026',
    image:
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80',
  },
];

const AUTO_SLIDE_MS = 4000;

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat Pagi';
  if (hour < 15) return 'Selamat Siang';
  if (hour < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

export default function DashboardScreen() {
  const { user } = useAuth();
  const initial = user?.name?.trim().charAt(0).toUpperCase() ?? 'U';

  const carouselRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [sliderWidth, setSliderWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (sliderWidth === 0 || isDragging) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % NEWS_SLIDES.length;
        carouselRef.current?.scrollTo({
          x: next * sliderWidth,
          animated: true,
        });
        return next;
      });
    }, AUTO_SLIDE_MS);

    return () => clearInterval(timer);
  }, [sliderWidth, isDragging]);

  const handleSliderLayout = (e: LayoutChangeEvent) => {
    const width = Math.round(e.nativeEvent.layout.width);
    if (width > 0 && width !== sliderWidth) {
      setSliderWidth(width);
    }
  };

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIsDragging(false);
    if (sliderWidth <= 0) return;
    const index = Math.round(e.nativeEvent.contentOffset.x / sliderWidth);
    const clamped = Math.max(0, Math.min(index, NEWS_SLIDES.length - 1));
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

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Header Gradasi Biru (Design System) */}
        <BrandHeader>
          <View style={styles.userRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <View style={styles.userTextGroup}>
              <Text style={styles.greetingText}>{getGreeting()},</Text>
              <Text style={styles.userName} numberOfLines={1}>
                {user?.name ?? 'Pengguna'}
              </Text>
            </View>
          </View>
        </BrandHeader>

        {/* Konten Beranda */}
        <View style={styles.body}>
          {/* Banner Berita 4 Slide Berganti Otomatis */}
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
                  {NEWS_SLIDES.map((item) => (
                    <View
                      key={item.id}
                      style={[styles.slideWrap, { width: sliderWidth }]}>
                      <View style={styles.newsCard}>
                        <Image
                          source={{ uri: item.image }}
                          style={StyleSheet.absoluteFill}
                          contentFit="cover"
                          transition={250}
                        />
                        <LinearGradient
                          colors={[
                            'rgba(15, 23, 42, 0.18)',
                            'rgba(15, 23, 42, 0.72)',
                          ]}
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

                        <View style={styles.newsTextBlock}>
                          <Text style={styles.newsTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          <Text style={styles.newsSummary} numberOfLines={2}>
                            {item.summary}
                          </Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </ScrollView>
              ) : null}
            </View>

            {/* Indikator Titik 4 Slide */}
            <View style={styles.dotsRow}>
              {NEWS_SLIDES.map((item, idx) => {
                const active = idx === activeIndex;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => goToSlide(idx)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Berita slide ${idx + 1}`}>
                    <View
                      style={[styles.dot, active && styles.dotActive]}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>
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
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: BrandColors.surfaceGlassFocused,
    borderWidth: 1.5,
    borderColor: BrandColors.borderGlass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: BrandColors.textOnPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  userTextGroup: {
    flex: 1,
    gap: 3,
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
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 16,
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
    height: 132,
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
});
