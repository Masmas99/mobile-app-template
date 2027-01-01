import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { BrandColors, Radius } from '@/constants/theme';

const OTP_LENGTH = 6;

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  shakeTrigger?: number;
}

export function OtpInput({
  value,
  onChange,
  onComplete,
  disabled = false,
  hasError = false,
  shakeTrigger = 0,
}: OtpInputProps) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [isFocused, setIsFocused] = useState(false);

  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (shakeTrigger > 0) {
      shakeX.value = withSequence(
        withTiming(-10, { duration: 45 }),
        withTiming(10, { duration: 45 }),
        withTiming(-8, { duration: 45 }),
        withTiming(8, { duration: 45 }),
        withTiming(-4, { duration: 40 }),
        withTiming(4, { duration: 40 }),
        withTiming(0, { duration: 40 })
      );
    }
  }, [shakeTrigger, shakeX]);

  const rowAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const handleChangeText = (text: string) => {
    const digits = text.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH);
    onChange(digits);
    if (digits.length === OTP_LENGTH && onComplete) {
      onComplete(digits);
    }
  };

  const activeIndex = Math.min(value.length, OTP_LENGTH - 1);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[styles.boxesRow, rowAnimatedStyle]}
        pointerEvents="none">
        {Array.from({ length: OTP_LENGTH }).map((_, index) => {
          const digit = value[index] ?? '';
          const isActive = isFocused && !disabled && index === activeIndex;
          return (
            <OtpBox
              key={index}
              digit={digit}
              isActive={isActive}
              hasError={hasError}
            />
          );
        })}
      </Animated.View>

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChangeText}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={OTP_LENGTH}
        editable={!disabled}
        caretHidden
        selectionColor="transparent"
        underlineColorAndroid="transparent"
        style={styles.overlayInput}
      />
    </View>
  );
}

function OtpBox({
  digit,
  isActive,
  hasError,
}: {
  digit: string;
  isActive: boolean;
  hasError: boolean;
}) {
  const boxScale = useSharedValue(1);
  const digitScale = useSharedValue(digit ? 1 : 0.4);
  const digitOpacity = useSharedValue(digit ? 1 : 0);
  const cursorOpacity = useSharedValue(1);

  useEffect(() => {
    if (digit) {
      boxScale.value = withSequence(
        withSpring(1.09, { damping: 10, stiffness: 260 }),
        withSpring(1, { damping: 14, stiffness: 220 })
      );
      digitScale.value = 0.5;
      digitOpacity.value = 0;
      digitScale.value = withSpring(1, { damping: 12, stiffness: 240 });
      digitOpacity.value = withTiming(1, { duration: 140 });
    } else {
      digitScale.value = withTiming(0.5, { duration: 100 });
      digitOpacity.value = withTiming(0, { duration: 100 });
    }
  }, [digit, boxScale, digitScale, digitOpacity]);

  useEffect(() => {
    if (isActive && !digit) {
      cursorOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 420, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.15, { duration: 420, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    } else {
      cursorOpacity.value = 0;
    }
  }, [isActive, digit, cursorOpacity]);

  const boxAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: boxScale.value }],
  }));

  const digitAnimatedStyle = useAnimatedStyle(() => ({
    opacity: digitOpacity.value,
    transform: [{ scale: digitScale.value }],
  }));

  const cursorAnimatedStyle = useAnimatedStyle(() => ({
    opacity: cursorOpacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.box,
        digit ? styles.boxFilled : null,
        isActive ? styles.boxActive : null,
        hasError ? styles.boxError : null,
        boxAnimatedStyle,
      ]}>
      {digit ? (
        <Animated.Text style={[styles.digitText, digitAnimatedStyle]}>
          {digit}
        </Animated.Text>
      ) : isActive ? (
        <Animated.View style={[styles.cursor, cursorAnimatedStyle]} />
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 56,
    position: 'relative',
  },
  overlayInput: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
    color: 'transparent',
    backgroundColor: 'transparent',
    fontSize: 1,
  },
  boxesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  box: {
    flex: 1,
    height: 56,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: BrandColors.borderGlass,
    backgroundColor: BrandColors.surfaceGlass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFilled: {
    backgroundColor: BrandColors.surfaceGlassFocused,
    borderColor: BrandColors.white,
  },
  boxActive: {
    backgroundColor: BrandColors.surfaceGlassFocused,
    borderColor: BrandColors.white,
    borderWidth: 2,
  },
  boxError: {
    borderColor: BrandColors.errorBorderSoft,
    backgroundColor: BrandColors.errorSurface,
  },
  digitText: {
    fontSize: 22,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  cursor: {
    width: 2,
    height: 24,
    borderRadius: 1,
    backgroundColor: BrandColors.white,
  },
});
