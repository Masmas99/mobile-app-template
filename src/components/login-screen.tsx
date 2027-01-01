import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ForgotPasswordFlow } from '@/components/forgot-password-flow';
import { BrandColors, Gradients, Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { usePopup } from '@/context/popup-context';
import { ApiError, type ValidationErrors } from '@/lib/api';
import { getRememberedEmail } from '@/lib/token-storage';

export function LoginScreen() {
  const { login } = useAuth();
  const { showError } = usePopup();

  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const passwordInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(
    null
  );
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, () => {
      scrollViewRef.current?.scrollTo({ y: 90, animated: true });
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    let active = true;
    getRememberedEmail()
      .then((savedEmail) => {
        if (active && savedEmail) {
          setEmail(savedEmail);
          setRememberMe(true);
        }
      })
      .catch(() => {
        // Ignore storage read error
      });
    return () => {
      active = false;
    };
  }, []);

  const handleForgotPassword = () => {
    Keyboard.dismiss();
    setShowForgotPassword(true);
  };

  if (showForgotPassword) {
    return (
      <ForgotPasswordFlow
        initialEmail={email}
        onBackToLogin={(prefillEmail) => {
          if (prefillEmail) {
            setEmail(prefillEmail);
          }
          setPassword('');
          setErrorMessage(null);
          setFieldErrors({});
          setShowForgotPassword(false);
        }}
      />
    );
  }

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();
    const nextFieldErrors: ValidationErrors = {};

    if (!trimmedEmail) {
      nextFieldErrors.email = ['Email wajib diisi.'];
    }
    if (!password) {
      nextFieldErrors.password = ['Password wajib diisi.'];
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setErrorMessage(null);
      return;
    }

    Keyboard.dismiss();
    setSubmitting(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      await login({ email: trimmedEmail, password }, { rememberMe });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) {
          setFieldErrors(err.errors);
        }
        setErrorMessage(err.message);
        showError('Login Gagal', err.message);
      } else {
        const msg = 'Terjadi kesalahan saat login. Silakan coba lagi.';
        setErrorMessage(msg);
        showError('Login Gagal', msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollViewRef}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          showsVerticalScrollIndicator={false}>
          {/* Bagian Atas: Roket & Awan menyatu dengan StatusBar */}
          <SafeAreaView edges={['top']} style={styles.heroWrapper}>
            <Image
              source={require('@/assets/images/og-loginform.webp')}
              style={styles.heroImage}
              contentFit="cover"
            />
          </SafeAreaView>

          {/* Ruang putih bersih di bawah awan sebelum lengkungan biru */}
          <View style={styles.whiteSpacer} />

          {/* Lengkungan kubah biru halus (convex arch) */}
          <View style={styles.archClip} pointerEvents="none">
            <View style={styles.archDome} />
          </View>

          {/* Area Form Login: Gradasi Biru ke Putih persis seperti referensi */}
          <LinearGradient
            colors={Gradients.brandVertical}
            locations={Gradients.brandVerticalLocations}
            style={styles.formGradient}>
            <View style={styles.formHeader}>
              <Text style={styles.title}>Masuk</Text>
              <Text style={styles.subtitle}>
                Masukkan email dan password akun Anda
              </Text>
            </View>

            {errorMessage ? (
              <View style={styles.errorBanner}>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={BrandColors.textOnPrimary}
                />
                <Text style={styles.errorBannerText}>{errorMessage}</Text>
              </View>
            ) : null}

            {/* Input Email */}
            <View style={styles.fieldGroup}>
              <View
                style={[
                  styles.inputPill,
                  focusedField === 'email' && styles.inputPillFocused,
                  fieldErrors.email?.length ? styles.inputPillError : null,
                ]}>
                <TextInput
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: [] }));
                    }
                  }}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Email"
                  placeholderTextColor={BrandColors.placeholderOnPrimary}
                  keyboardType="email-address"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordInputRef.current?.focus()}
                  blurOnSubmit={false}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  editable={!submitting}
                  style={styles.input}
                />
                <Ionicons name="person" size={20} color={BrandColors.textOnPrimary} />
              </View>
              {fieldErrors.email?.[0] ? (
                <Text style={styles.fieldError}>{fieldErrors.email[0]}</Text>
              ) : null}
            </View>

            {/* Input Password */}
            <View style={styles.fieldGroup}>
              <View
                style={[
                  styles.inputPill,
                  focusedField === 'password' && styles.inputPillFocused,
                  fieldErrors.password?.length ? styles.inputPillError : null,
                ]}>
                <TextInput
                  ref={passwordInputRef}
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: [] }));
                    }
                  }}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Password"
                  placeholderTextColor={BrandColors.placeholderOnPrimary}
                  secureTextEntry={!showPassword}
                  returnKeyType="done"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="password"
                  editable={!submitting}
                  onSubmitEditing={handleSubmit}
                  style={styles.input}
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? 'Sembunyikan password' : 'Lihat password'
                  }>
                  <Ionicons
                    name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={21}
                    color={BrandColors.textOnPrimary}
                  />
                </Pressable>
              </View>
              {fieldErrors.password?.[0] ? (
                <Text style={styles.fieldError}>{fieldErrors.password[0]}</Text>
              ) : null}
            </View>

            {/* Baris Remember me (toggle di kiri) & Lupa Password? (di kanan) */}
            <View style={styles.optionsRow}>
              <Pressable
                onPress={() => setRememberMe((prev) => !prev)}
                disabled={submitting}
                style={styles.rememberLeft}
                hitSlop={8}
                accessibilityRole="switch"
                accessibilityState={{ checked: rememberMe }}>
                <View
                  style={[
                    styles.toggleTrack,
                    rememberMe && styles.toggleTrackActive,
                  ]}>
                  <View
                    style={[
                      styles.toggleThumb,
                      rememberMe && styles.toggleThumbActive,
                    ]}
                  />
                </View>
                <Text style={styles.rememberLabel}>Remember me</Text>
              </Pressable>

              <Pressable
                onPress={handleForgotPassword}
                disabled={submitting}
                hitSlop={8}>
                <Text style={styles.forgotText}>Lupa Password?</Text>
              </Pressable>
            </View>

            {/* Tombol Masuk Putih Pill */}
            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={({ pressed }) => [
                styles.submitButton,
                (pressed || submitting) && styles.submitButtonPressed,
              ]}>
              {submitting ? (
                <ActivityIndicator color={BrandColors.primaryStrong} />
              ) : (
                <Text style={styles.submitText}>Masuk</Text>
              )}
            </Pressable>

            <SafeAreaView edges={['bottom']} />
          </LinearGradient>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BrandColors.primaryTint,
  },
  keyboardView: {
    flex: 1,
  },
  scroll: {
    flex: 1,
    backgroundColor: BrandColors.primaryTint,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: BrandColors.primaryTint,
  },
  heroWrapper: {
    backgroundColor: BrandColors.primary,
  },
  heroImage: {
    width: '100%',
    aspectRatio: 738 / 455,
  },
  whiteSpacer: {
    height: 36,
    backgroundColor: BrandColors.white,
  },
  archClip: {
    height: 46,
    width: '100%',
    backgroundColor: BrandColors.white,
    overflow: 'hidden',
    alignItems: 'center',
  },
  archDome: {
    width: '175%',
    height: 280,
    borderTopLeftRadius: 420,
    borderTopRightRadius: 420,
    backgroundColor: BrandColors.primaryDome,
  },
  formGradient: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 16,
  },
  formHeader: {
    gap: 6,
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: BrandColors.textOnPrimaryMuted,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BrandColors.errorSurface,
    borderWidth: 1,
    borderColor: BrandColors.errorBorder,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: BrandColors.textOnPrimary,
  },
  fieldGroup: {
    gap: 6,
  },
  inputPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 54,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: BrandColors.borderGlass,
    backgroundColor: BrandColors.surfaceGlass,
    paddingHorizontal: 22,
  },
  inputPillFocused: {
    borderColor: BrandColors.white,
    backgroundColor: BrandColors.surfaceGlassFocused,
  },
  inputPillError: {
    borderColor: BrandColors.errorBorderSoft,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: BrandColors.textOnPrimary,
    paddingVertical: 0,
  },
  fieldError: {
    fontSize: 12,
    color: BrandColors.errorTextLight,
    marginLeft: 14,
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  rememberLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toggleTrack: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: BrandColors.surfaceToggleOff,
    padding: 3,
    justifyContent: 'center',
  },
  toggleTrackActive: {
    backgroundColor: BrandColors.white,
  },
  toggleThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: BrandColors.white,
    alignSelf: 'flex-start',
  },
  toggleThumbActive: {
    backgroundColor: BrandColors.toggleThumbActive,
    alignSelf: 'flex-end',
  },
  rememberLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: BrandColors.textOnPrimary,
  },
  forgotText: {
    fontSize: 14,
    fontWeight: '600',
    color: BrandColors.textOnPrimary,
  },
  submitButton: {
    height: 54,
    borderRadius: Radius.pill,
    backgroundColor: BrandColors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 6,
  },
  submitButtonPressed: {
    opacity: 0.88,
  },
  submitText: {
    fontSize: 16,
    fontWeight: '700',
    color: BrandColors.primaryStrong,
  },
});
