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

import { OtpInput } from '@/components/otp-input';
import { BrandColors, Gradients, Radius } from '@/constants/theme';
import { usePopup } from '@/context/popup-context';
import {
  ApiError,
  forgotPassword,
  resetPassword,
  verifyOtp,
  type ValidationErrors,
} from '@/lib/api';

type Step = 'email' | 'otp' | 'reset';

interface ForgotPasswordFlowProps {
  initialEmail?: string;
  onBackToLogin: (prefillEmail?: string) => void;
}

export function ForgotPasswordFlow({
  initialEmail = '',
  onBackToLogin,
}: ForgotPasswordFlowProps) {
  const { showSuccess, showError } = usePopup();
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const confirmPasswordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [cooldown, setCooldown] = useState(0);
  const [otpShakeTrigger, setOtpShakeTrigger] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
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
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleRequestOtp = async () => {
    const trimmed = email.trim();
    if (!trimmed) {
      setFieldErrors({ email: ['Email wajib diisi.'] });
      setErrorMessage(null);
      return;
    }

    Keyboard.dismiss();
    setSubmitting(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      const res = await forgotPassword(trimmed);
      setInfoMessage(res.message);
      setCooldown(60);
      setOtp('');
      setStep('otp');
      showSuccess('OTP Terkirim', res.message);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setFieldErrors(err.errors);
        if (err.status === 429 && err.retryAfter) {
          setCooldown(err.retryAfter);
        }
        setErrorMessage(err.message);
        showError('Gagal Kirim OTP', err.message);
      } else {
        const msg = 'Gagal mengirim OTP. Silakan coba lagi.';
        setErrorMessage(msg);
        showError('Gagal Kirim OTP', msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await forgotPassword(email.trim());
      setInfoMessage(res.message);
      setCooldown(60);
      setOtp('');
      showSuccess('OTP Terkirim Ulang', res.message);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 429 && err.retryAfter) {
          setCooldown(err.retryAfter);
        }
        setErrorMessage(err.message);
        showError('Gagal Kirim Ulang', err.message);
      } else {
        const msg = 'Gagal mengirim ulang OTP.';
        setErrorMessage(msg);
        showError('Gagal Kirim Ulang', msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (overrideOtp?: string) => {
    const trimmedOtp = (overrideOtp ?? otp).trim();
    if (trimmedOtp.length !== 6) {
      setFieldErrors({ otp: ['Masukkan 6 digit kode OTP.'] });
      setErrorMessage(null);
      setOtpShakeTrigger((prev) => prev + 1);
      return;
    }

    Keyboard.dismiss();
    setSubmitting(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      const res = await verifyOtp({ email: email.trim(), otp: trimmedOtp });
      setResetToken(res.data.reset_token);
      setInfoMessage(res.message);
      setStep('reset');
      showSuccess('OTP Terverifikasi', res.message);
    } catch (err) {
      setOtpShakeTrigger((prev) => prev + 1);
      if (err instanceof ApiError) {
        if (err.action === 'redirect_login') {
          showError('Verifikasi Gagal', err.message, () =>
            onBackToLogin(email.trim())
          );
          return;
        }
        if (err.errors) setFieldErrors(err.errors);
        setErrorMessage(err.message);
        showError('OTP Tidak Valid', err.message);
      } else {
        const msg = 'Gagal memverifikasi OTP.';
        setErrorMessage(msg);
        showError('Verifikasi Gagal', msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    const nextErrors: ValidationErrors = {};
    if (password.length < 8) {
      nextErrors.password = ['Password minimal 8 karakter.'];
    }
    if (password !== passwordConfirmation) {
      nextErrors.password_confirmation = ['Konfirmasi password tidak cocok.'];
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMessage(null);
      return;
    }

    Keyboard.dismiss();
    setSubmitting(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      const res = await resetPassword({
        email: email.trim(),
        reset_token: resetToken,
        password,
        password_confirmation: passwordConfirmation,
      });
      showSuccess('Password Diubah', res.message, () =>
        onBackToLogin(email.trim())
      );
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.action === 'redirect_login') {
          showError('Sesi Reset Kedaluwarsa', err.message, () =>
            onBackToLogin(email.trim())
          );
          return;
        }
        if (err.errors) setFieldErrors(err.errors);
        setErrorMessage(err.message);
        showError('Gagal Reset Password', err.message);
      } else {
        const msg = 'Gagal mengubah password.';
        setErrorMessage(msg);
        showError('Gagal Reset Password', msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const headerTitle =
    step === 'email'
      ? 'Lupa Password'
      : step === 'otp'
        ? 'Verifikasi OTP'
        : 'Password Baru';

  const headerSubtitle =
    step === 'email'
      ? 'Masukkan email terdaftar untuk menerima kode OTP 6 digit.'
      : step === 'otp'
        ? `Masukkan 6 digit kode OTP yang dikirim ke ${email.trim()}.`
        : 'Buat password baru minimal 8 karakter untuk akun Anda.';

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
          <SafeAreaView edges={['top']} style={styles.heroWrapper}>
            <Image
              source={require('@/assets/images/og-loginform.webp')}
              style={styles.heroImage}
              contentFit="cover"
            />
          </SafeAreaView>

          <View style={styles.whiteSpacer} />

          <View style={styles.archClip} pointerEvents="none">
            <View style={styles.archDome} />
          </View>

          <LinearGradient
            colors={Gradients.brandVertical}
            locations={Gradients.brandVerticalLocations}
            style={styles.formGradient}>
            <View style={styles.formHeader}>
              <Text style={styles.title}>{headerTitle}</Text>
              <Text style={styles.subtitle}>{headerSubtitle}</Text>
            </View>

            {infoMessage && !errorMessage ? (
              <View style={styles.infoBanner}>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={18}
                  color={BrandColors.textOnPrimary}
                />
                <Text style={styles.bannerText}>{infoMessage}</Text>
              </View>
            ) : null}

            {errorMessage ? (
              <View style={styles.errorBanner}>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={BrandColors.textOnPrimary}
                />
                <Text style={styles.bannerText}>{errorMessage}</Text>
              </View>
            ) : null}

            {step === 'email' ? (
              <>
                <View style={styles.fieldGroup}>
                  <View
                    style={[
                      styles.inputPill,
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
                      placeholder="Email"
                      placeholderTextColor={BrandColors.placeholderOnPrimary}
                      keyboardType="email-address"
                      returnKeyType="done"
                      onSubmitEditing={handleRequestOtp}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="email"
                      editable={!submitting}
                      style={styles.input}
                    />
                    <Ionicons
                      name="mail"
                      size={20}
                      color={BrandColors.textOnPrimary}
                    />
                  </View>
                  {fieldErrors.email?.[0] ? (
                    <Text style={styles.fieldError}>
                      {fieldErrors.email[0]}
                    </Text>
                  ) : null}
                </View>

                <Pressable
                  onPress={handleRequestOtp}
                  disabled={submitting}
                  style={({ pressed }) => [
                    styles.submitButton,
                    (pressed || submitting) && styles.submitButtonPressed,
                  ]}>
                  {submitting ? (
                    <ActivityIndicator color={BrandColors.primaryStrong} />
                  ) : (
                    <Text style={styles.submitText}>Kirim Kode OTP</Text>
                  )}
                </Pressable>
              </>
            ) : null}

            {step === 'otp' ? (
              <>
                <View style={styles.fieldGroup}>
                  <OtpInput
                    value={otp}
                    onChange={(digits) => {
                      setOtp(digits);
                      if (fieldErrors.otp) {
                        setFieldErrors((prev) => ({ ...prev, otp: [] }));
                      }
                      if (errorMessage) {
                        setErrorMessage(null);
                      }
                    }}
                    onComplete={(digits) => handleVerifyOtp(digits)}
                    disabled={submitting}
                    hasError={Boolean(fieldErrors.otp?.length || errorMessage)}
                    shakeTrigger={otpShakeTrigger}
                  />
                  {fieldErrors.otp?.[0] ? (
                    <Text style={styles.fieldError}>{fieldErrors.otp[0]}</Text>
                  ) : null}
                </View>

                <View style={styles.otpRow}>
                  <Text style={styles.cooldownText}>
                    {cooldown > 0
                      ? `Berlaku ${cooldown} detik`
                      : 'Kode OTP kedaluwarsa'}
                  </Text>
                  <Pressable
                    onPress={handleResendOtp}
                    disabled={cooldown > 0 || submitting}
                    hitSlop={8}>
                    <Text
                      style={[
                        styles.resendText,
                        cooldown > 0 && styles.resendTextDisabled,
                      ]}>
                      Kirim Ulang OTP
                    </Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => handleVerifyOtp()}
                  disabled={submitting}
                  style={({ pressed }) => [
                    styles.submitButton,
                    (pressed || submitting) && styles.submitButtonPressed,
                  ]}>
                  {submitting ? (
                    <ActivityIndicator color={BrandColors.primaryStrong} />
                  ) : (
                    <Text style={styles.submitText}>Verifikasi OTP</Text>
                  )}
                </Pressable>
              </>
            ) : null}

            {step === 'reset' ? (
              <>
                <View style={styles.fieldGroup}>
                  <View
                    style={[
                      styles.inputPill,
                      fieldErrors.password?.length
                        ? styles.inputPillError
                        : null,
                    ]}>
                    <TextInput
                      value={password}
                      onChangeText={(text) => {
                        setPassword(text);
                        if (fieldErrors.password) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            password: [],
                          }));
                        }
                      }}
                      placeholder="Password baru (min. 8 karakter)"
                      placeholderTextColor={BrandColors.placeholderOnPrimary}
                      secureTextEntry={!showPassword}
                      returnKeyType="next"
                      onSubmitEditing={() =>
                        confirmPasswordRef.current?.focus()
                      }
                      blurOnSubmit={false}
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!submitting}
                      style={styles.input}
                    />
                    <Pressable
                      onPress={() => setShowPassword((prev) => !prev)}
                      hitSlop={10}>
                      <Ionicons
                        name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                        size={21}
                        color={BrandColors.textOnPrimary}
                      />
                    </Pressable>
                  </View>
                  {fieldErrors.password?.[0] ? (
                    <Text style={styles.fieldError}>
                      {fieldErrors.password[0]}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.fieldGroup}>
                  <View
                    style={[
                      styles.inputPill,
                      fieldErrors.password_confirmation?.length
                        ? styles.inputPillError
                        : null,
                    ]}>
                    <TextInput
                      ref={confirmPasswordRef}
                      value={passwordConfirmation}
                      onChangeText={(text) => {
                        setPasswordConfirmation(text);
                        if (fieldErrors.password_confirmation) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            password_confirmation: [],
                          }));
                        }
                      }}
                      placeholder="Konfirmasi password baru"
                      placeholderTextColor={BrandColors.placeholderOnPrimary}
                      secureTextEntry={!showConfirmPassword}
                      returnKeyType="done"
                      onSubmitEditing={handleResetPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!submitting}
                      style={styles.input}
                    />
                    <Pressable
                      onPress={() => setShowConfirmPassword((prev) => !prev)}
                      hitSlop={10}>
                      <Ionicons
                        name={
                          showConfirmPassword
                            ? 'eye-outline'
                            : 'eye-off-outline'
                        }
                        size={21}
                        color={BrandColors.textOnPrimary}
                      />
                    </Pressable>
                  </View>
                  {fieldErrors.password_confirmation?.[0] ? (
                    <Text style={styles.fieldError}>
                      {fieldErrors.password_confirmation[0]}
                    </Text>
                  ) : null}
                </View>

                <Pressable
                  onPress={handleResetPassword}
                  disabled={submitting}
                  style={({ pressed }) => [
                    styles.submitButton,
                    (pressed || submitting) && styles.submitButtonPressed,
                  ]}>
                  {submitting ? (
                    <ActivityIndicator color={BrandColors.primaryStrong} />
                  ) : (
                    <Text style={styles.submitText}>Simpan Password Baru</Text>
                  )}
                </Pressable>
              </>
            ) : null}

            <Pressable
              onPress={() => onBackToLogin(email.trim() || undefined)}
              disabled={submitting}
              style={styles.backLink}
              hitSlop={8}>
              <Ionicons
                name="arrow-back"
                size={16}
                color={BrandColors.primaryStrong}
              />
              <Text style={styles.backLinkText}>Kembali ke Login</Text>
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
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BrandColors.surfaceGlassFocused,
    borderWidth: 1,
    borderColor: BrandColors.borderGlass,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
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
  bannerText: {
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
  otpInput: {
    letterSpacing: 4,
    fontWeight: '700',
  },
  fieldError: {
    fontSize: 12,
    color: BrandColors.errorTextLight,
    marginLeft: 14,
  },
  otpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  cooldownText: {
    fontSize: 13,
    fontWeight: '500',
    color: BrandColors.textOnPrimaryMuted,
  },
  resendText: {
    fontSize: 13,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  resendTextDisabled: {
    opacity: 0.5,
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
    marginTop: 4,
  },
  submitButtonPressed: {
    opacity: 0.88,
  },
  submitText: {
    fontSize: 16,
    fontWeight: '700',
    color: BrandColors.primaryStrong,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 6,
    paddingVertical: 8,
  },
  backLinkText: {
    fontSize: 14,
    fontWeight: '700',
    color: BrandColors.primaryStrong,
  },
});
