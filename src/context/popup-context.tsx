import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { BrandColors, Gradients, Radius } from '@/constants/theme';

export type PopupType = 'success' | 'error' | 'warning' | 'info';

export interface PopupOptions {
  type?: PopupType;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void;
}

interface PopupContextValue {
  popup: PopupOptions | null;
  showPopup: (options: PopupOptions) => void;
  showSuccess: (title: string, message: string, onConfirm?: () => void) => void;
  showError: (title: string, message: string, onConfirm?: () => void) => void;
  showConfirm: (
    options: Omit<PopupOptions, 'type'> & { type?: PopupType }
  ) => void;
  hidePopup: () => void;
  registerModalHost: () => () => void;
}

const PopupContext = createContext<PopupContextValue | null>(null);

const TYPE_CONFIG: Record<
  PopupType,
  {
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    bg: string;
  }
> = {
  success: {
    icon: 'checkmark-circle',
    color: BrandColors.success,
    bg: BrandColors.successBg,
  },
  error: {
    icon: 'close-circle',
    color: BrandColors.error,
    bg: BrandColors.errorBg,
  },
  warning: {
    icon: 'alert-circle',
    color: BrandColors.warning,
    bg: BrandColors.warningBg,
  },
  info: {
    icon: 'information-circle',
    color: BrandColors.primary,
    bg: BrandColors.primaryTint,
  },
};

function PopupContent({
  popup,
  onConfirm,
  onCancel,
}: {
  popup: PopupOptions;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const scale = useSharedValue(0.88);
  const opacity = useSharedValue(0);

  useEffect(() => {
    scale.value = 0.88;
    opacity.value = 0;
    scale.value = withSpring(1, { damping: 16, stiffness: 260 });
    opacity.value = withTiming(1, { duration: 160 });
  }, [popup, scale, opacity]);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const currentType = popup.type ?? 'info';
  const config = TYPE_CONFIG[currentType];
  const hasCancel = Boolean(popup.cancelText);

  return (
    <View style={styles.backdrop}>
      <Animated.View style={[styles.card, cardAnimatedStyle]}>
        <View style={[styles.iconCircle, { backgroundColor: config.bg }]}>
          <Ionicons name={config.icon} size={34} color={config.color} />
        </View>

        <Text style={styles.title}>{popup.title}</Text>
        <Text style={styles.message}>{popup.message}</Text>

        <View style={styles.actionsRow}>
          {hasCancel ? (
            <Pressable
              onPress={onCancel}
              style={({ pressed }) => [
                styles.cancelBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.cancelText}>{popup.cancelText}</Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={onConfirm}
            style={({ pressed }) => [
              styles.confirmWrap,
              pressed && styles.pressed,
            ]}>
            {popup.destructive || currentType === 'error' ? (
              <View style={[styles.confirmBtn, styles.destructiveBtn]}>
                <Text style={styles.confirmText}>
                  {popup.confirmText ?? 'OK'}
                </Text>
              </View>
            ) : (
              <LinearGradient
                colors={Gradients.brandButton}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.confirmBtn}>
                <Text style={styles.confirmText}>
                  {popup.confirmText ?? 'OK'}
                </Text>
              </LinearGradient>
            )}
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}

/**
 * Place inside full-screen <Modal> components so popups render cleanly
 * on iOS (which disallows presenting a second native Modal on top of a Modal).
 */
export function PopupModalHost() {
  const ctx = useContext(PopupContext);

  useEffect(() => {
    if (!ctx) return;
    return ctx.registerModalHost();
  }, [ctx]);

  if (!ctx?.popup) return null;

  const current = ctx.popup;

  const handleConfirm = () => {
    const callback = current.onConfirm;
    ctx.hidePopup();
    if (callback) {
      void callback();
    }
  };

  const handleCancel = () => {
    const callback = current.onCancel;
    ctx.hidePopup();
    if (callback) {
      callback();
    }
  };

  return (
    <View style={styles.inlineHost}>
      <PopupContent
        popup={current}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </View>
  );
}

export function PopupProvider({ children }: { children: ReactNode }) {
  const [popup, setPopup] = useState<PopupOptions | null>(null);
  const [modalHostCount, setModalHostCount] = useState(0);

  const registerModalHost = useCallback(() => {
    setModalHostCount((prev) => prev + 1);
    return () => {
      setModalHostCount((prev) => Math.max(0, prev - 1));
    };
  }, []);

  const hidePopup = useCallback(() => {
    setPopup(null);
  }, []);

  const showPopup = useCallback((options: PopupOptions) => {
    setPopup(options);
  }, []);

  const showSuccess = useCallback(
    (title: string, message: string, onConfirm?: () => void) => {
      setPopup({
        type: 'success',
        title,
        message,
        confirmText: 'OK',
        onConfirm,
      });
    },
    []
  );

  const showError = useCallback(
    (title: string, message: string, onConfirm?: () => void) => {
      setPopup({
        type: 'error',
        title,
        message,
        confirmText: 'OK',
        onConfirm,
      });
    },
    []
  );

  const showConfirm = useCallback(
    (options: Omit<PopupOptions, 'type'> & { type?: PopupType }) => {
      setPopup({
        type: options.type ?? 'warning',
        cancelText: options.cancelText ?? 'Batal',
        confirmText: options.confirmText ?? 'Ya',
        ...options,
      });
    },
    []
  );

  const handleConfirm = () => {
    const callback = popup?.onConfirm;
    setPopup(null);
    if (callback) {
      void callback();
    }
  };

  const handleCancel = () => {
    const callback = popup?.onCancel;
    setPopup(null);
    if (callback) {
      callback();
    }
  };

  const hasCancel = Boolean(popup?.cancelText);
  const shouldRenderRootModal = Boolean(popup) && modalHostCount === 0;

  return (
    <PopupContext.Provider
      value={{
        popup,
        showPopup,
        showSuccess,
        showError,
        showConfirm,
        hidePopup,
        registerModalHost,
      }}>
      {children}

      <Modal
        visible={shouldRenderRootModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={hasCancel ? handleCancel : handleConfirm}>
        {popup ? (
          <PopupContent
            popup={popup}
            onConfirm={handleConfirm}
            onCancel={handleCancel}
          />
        ) : null}
      </Modal>
    </PopupContext.Provider>
  );
}

export function usePopup(): PopupContextValue {
  const ctx = useContext(PopupContext);
  if (!ctx) {
    throw new Error('usePopup harus digunakan di dalam PopupProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  inlineHost: {
    ...StyleSheet.absoluteFill,
    zIndex: 9999,
    elevation: 99,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: BrandColors.white,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 20,
    alignItems: 'center',
    gap: 10,
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: BrandColors.textPrimary,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    color: BrandColors.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: Radius.pill,
    backgroundColor: BrandColors.primaryTint,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: BrandColors.textSecondary,
  },
  confirmWrap: {
    flex: 1,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  confirmBtn: {
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destructiveBtn: {
    backgroundColor: BrandColors.error,
  },
  confirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  pressed: {
    opacity: 0.82,
  },
});
