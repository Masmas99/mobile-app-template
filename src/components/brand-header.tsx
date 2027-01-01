import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandColors, Gradients } from '@/constants/theme';

interface BrandHeaderProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

export function BrandHeader({
  children,
  style,
  contentStyle,
}: BrandHeaderProps) {
  return (
    <LinearGradient
      colors={Gradients.brandHeader}
      locations={Gradients.brandHeaderLocations}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.headerGradient, style]}>
      <View style={styles.headerDecorLayer} pointerEvents="none">
        <View style={styles.lightBeam} />
        <View style={styles.orbTopRight} />
        <View style={styles.ringOuter} />
        <View style={styles.ringInner} />
        <View style={styles.orbBottomLeft} />
        <View style={styles.waveGlowBottom} />
        <View style={[styles.sparkDot, styles.sparkDot1]} />
        <View style={[styles.sparkDot, styles.sparkDot2]} />
        <View style={[styles.sparkDot, styles.sparkDot3]} />
        <View style={[styles.sparkDot, styles.sparkDot4]} />
      </View>

      <SafeAreaView edges={['top']} style={[styles.headerContent, contentStyle]}>
        {children}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  headerGradient: {
    paddingBottom: 60,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 8,
  },
  headerDecorLayer: {
    ...StyleSheet.absoluteFill,
  },
  lightBeam: {
    position: 'absolute',
    width: 140,
    height: 360,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    top: -90,
    left: '34%',
    transform: [{ rotate: '-26deg' }],
  },
  orbTopRight: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    top: -80,
    right: -60,
  },
  ringOuter: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    top: -95,
    right: -75,
  },
  ringInner: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    top: -45,
    right: -25,
  },
  orbBottomLeft: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(203, 224, 251, 0.16)',
    bottom: -65,
    left: -45,
  },
  waveGlowBottom: {
    position: 'absolute',
    width: '130%',
    height: 84,
    borderTopLeftRadius: 220,
    borderTopRightRadius: 220,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    bottom: -44,
    left: '-15%',
  },
  sparkDot: {
    position: 'absolute',
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
  },
  sparkDot1: {
    width: 5,
    height: 5,
    top: 42,
    right: 96,
  },
  sparkDot2: {
    width: 3,
    height: 3,
    top: 74,
    right: 54,
    opacity: 0.7,
  },
  sparkDot3: {
    width: 4,
    height: 4,
    bottom: 26,
    right: 130,
    opacity: 0.55,
  },
  sparkDot4: {
    width: 3,
    height: 3,
    top: 52,
    left: 28,
    opacity: 0.5,
  },
  headerContent: {
    paddingHorizontal: 22,
    paddingTop: 22,
  },
});
