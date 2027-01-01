import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BrandHeader } from '@/components/brand-header';
import { BrandColors, Gradients, Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { PopupModalHost, usePopup } from '@/context/popup-context';
import { useKeyboardHeight } from '@/hooks/use-keyboard-height';
import {
  ApiError,
  deleteProfileAvatar,
  updateProfile,
  updateUser,
  uploadProfileAvatar,
  type ValidationErrors,
} from '@/lib/api';
import { compressImageForUpload } from '@/lib/image-compress';

interface ProfileScreenModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ProfileScreenModal({
  visible,
  onClose,
}: ProfileScreenModalProps) {
  const { user, token, setUserProfile, refreshUser } = useAuth();
  const { showSuccess, showError, showConfirm } = usePopup();

  const [refreshing, setRefreshing] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);

  // Update Password form state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<ValidationErrors>({});

  // Edit Profile bottom sheet state (nama & email via PATCH /api/profile)
  const [editVisible, setEditVisible] = useState(false);
  const editKeyboardHeight = useKeyboardHeight(editVisible);
  const screenKeyboardHeight = useKeyboardHeight(visible && !editVisible);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileErrors, setProfileErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    if (!visible) {
      setEditVisible(false);
      setNewPassword('');
      setConfirmPassword('');
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setPasswordErrors({});
      setProfileErrors({});
    }
  }, [visible]);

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

  const handlePickAvatar = async () => {
    if (!token || avatarBusy) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showError(
        'Izin Diperlukan',
        'Izinkan akses galeri foto untuk mengganti foto profil Anda.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) {
      return;
    }

    const asset = result.assets[0];

    setAvatarBusy(true);
    try {
      const compressed = await compressImageForUpload(asset, {
        maxWidth: 600,
        quality: 0.75,
        filePrefix: 'avatar',
      });
      const updatedUser = await uploadProfileAvatar(token, compressed);
      setUserProfile(updatedUser);
      showSuccess('Berhasil', 'Foto profil Anda berhasil diperbarui.');
    } catch (err) {
      showError(
        'Gagal Upload Foto',
        err instanceof Error ? err.message : 'Gagal mengunggah foto profil.'
      );
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleDeleteAvatar = () => {
    if (!token || avatarBusy || !user?.avatar) return;
    showConfirm({
      type: 'warning',
      title: 'Hapus Foto Profil',
      message: 'Apakah Anda yakin ingin menghapus foto profil saat ini?',
      confirmText: 'Hapus',
      cancelText: 'Batal',
      destructive: true,
      onConfirm: async () => {
        setAvatarBusy(true);
        try {
          const updatedUser = await deleteProfileAvatar(token);
          setUserProfile(updatedUser);
          showSuccess('Berhasil', 'Foto profil telah dihapus.');
        } catch (err) {
          showError(
            'Gagal Menghapus',
            err instanceof Error ? err.message : 'Gagal menghapus foto profil.'
          );
        } finally {
          setAvatarBusy(false);
        }
      },
    });
  };

  const openEditProfile = () => {
    setName(user?.name ?? '');
    setEmail(user?.email ?? '');
    setProfileErrors({});
    setEditVisible(true);
  };

  const handleSaveProfile = async () => {
    if (!token || !user) return;
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const nextErrors: ValidationErrors = {};

    if (!trimmedName) nextErrors.name = ['Nama wajib diisi.'];
    if (!trimmedEmail) nextErrors.email = ['Email wajib diisi.'];

    if (Object.keys(nextErrors).length > 0) {
      setProfileErrors(nextErrors);
      return;
    }

    setSavingProfile(true);
    setProfileErrors({});

    try {
      const updatedUser = await updateProfile(token, {
        name: trimmedName,
        email: trimmedEmail,
      });
      setUserProfile(updatedUser);
      setEditVisible(false);
      showSuccess('Berhasil', 'Informasi profil berhasil diperbarui.');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setProfileErrors(err.errors);
        showError('Gagal Memperbarui', err.message);
      } else {
        showError('Gagal Memperbarui', 'Terjadi kesalahan saat menyimpan.');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!token || !user) return;
    const nextErrors: ValidationErrors = {};

    if (newPassword.length < 8) {
      nextErrors.password = ['Password baru minimal 8 karakter.'];
    }
    if (newPassword !== confirmPassword) {
      nextErrors.password_confirmation = ['Konfirmasi password tidak cocok.'];
    }

    if (Object.keys(nextErrors).length > 0) {
      setPasswordErrors(nextErrors);
      return;
    }

    Keyboard.dismiss();
    setSavingPassword(true);
    setPasswordErrors({});

    try {
      await updateUser(token, user.id, {
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setNewPassword('');
      setConfirmPassword('');
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      showSuccess('Berhasil', 'Password akun Anda berhasil diperbarui.');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setPasswordErrors(err.errors);
        showError('Gagal Ubah Password', err.message);
      } else {
        showError(
          'Gagal Ubah Password',
          'Terjadi kesalahan saat mengubah password.'
        );
      }
    } finally {
      setSavingPassword(false);
    }
  };

  const initial = user?.name?.trim().charAt(0).toUpperCase() ?? 'U';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={() => {
        if (editVisible) {
          setEditVisible(false);
        } else {
          onClose();
        }
      }}>
      <SafeAreaProvider>
        <View style={styles.root}>
          <StatusBar style="light" />
          <BrandHeader
            style={styles.headerSpacing}
            contentStyle={styles.headerContent}>
            <View style={styles.headerBar}>
              <Pressable
                onPress={onClose}
                style={styles.headerIconBtn}
                hitSlop={8}>
                <Ionicons
                  name="arrow-back"
                  size={20}
                  color={BrandColors.textOnPrimary}
                />
              </Pressable>
              <Text style={styles.headerTitle}>Profile</Text>
              <View style={styles.headerIconSpacer} />
            </View>

            <View style={styles.profileHero}>
              <Pressable
                onPress={handlePickAvatar}
                disabled={avatarBusy}
                style={styles.avatarWrap}>
                <View style={styles.avatar}>
                  {avatarBusy ? (
                    <ActivityIndicator color={BrandColors.textOnPrimary} />
                  ) : user?.avatar ? (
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
                <View style={styles.cameraBadge}>
                  <Ionicons
                    name="camera"
                    size={14}
                    color={BrandColors.primary}
                  />
                </View>
              </Pressable>

              <Text style={styles.userName}>{user?.name ?? 'Pengguna'}</Text>
              <Text style={styles.userEmail}>{user?.email ?? '-'}</Text>

              <View style={styles.heroBadgesRow}>
                {user?.role ? (
                  <View style={styles.rolePill}>
                    <Text style={styles.rolePillText}>
                      {user.role === 'superadmin' ? 'Superadmin' : 'User'}
                    </Text>
                  </View>
                ) : null}

                {user?.avatar ? (
                  <Pressable
                    onPress={handleDeleteAvatar}
                    disabled={avatarBusy}
                    style={({ pressed }) => [
                      styles.deletePhotoPill,
                      pressed && styles.pressed,
                    ]}>
                    <Ionicons
                      name="trash-outline"
                      size={12}
                      color={BrandColors.textOnPrimary}
                    />
                    <Text style={styles.rolePillText}>Hapus Foto</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </BrandHeader>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: 32 + screenKeyboardHeight },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={BrandColors.primary}
                colors={[BrandColors.primary]}
              />
            }>
            {/* Informasi Akun */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>Informasi Akun</Text>
                <Pressable
                  onPress={openEditProfile}
                  style={({ pressed }) => [
                    styles.editChip,
                    pressed && styles.pressed,
                  ]}>
                  <Ionicons
                    name="create-outline"
                    size={14}
                    color={BrandColors.primary}
                  />
                  <Text style={styles.editChipText}>Edit</Text>
                </Pressable>
              </View>
              <InfoRow label="Nama Lengkap" value={user?.name ?? '-'} />
              <InfoRow label="Email" value={user?.email ?? '-'} />
              <InfoRow
                label="Role"
                value={user?.role === 'superadmin' ? 'Superadmin' : 'User'}
                isLast
              />
            </View>

            {/* Ubah Password */}
            <View style={styles.card}>
              <View style={styles.passwordCardHeader}>
                <View style={styles.passwordIconCircle}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={18}
                    color={BrandColors.primary}
                  />
                </View>
                <View style={styles.passwordHeaderText}>
                  <Text style={styles.cardTitle}>Ubah Password</Text>
                  <Text style={styles.cardSubtitle}>
                    Ganti password akun Anda (minimal 8 karakter)
                  </Text>
                </View>
              </View>

              <View style={styles.formGap}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Password Baru</Text>
                  <View
                    style={[
                      styles.passwordRow,
                      passwordErrors.password?.length
                        ? styles.inputError
                        : null,
                    ]}>
                    <TextInput
                      value={newPassword}
                      onChangeText={(t) => {
                        setNewPassword(t);
                        if (passwordErrors.password) {
                          setPasswordErrors((prev) => ({
                            ...prev,
                            password: [],
                          }));
                        }
                      }}
                      placeholder="Masukkan password baru"
                      placeholderTextColor={BrandColors.textMuted}
                      secureTextEntry={!showNewPassword}
                      autoCapitalize="none"
                      editable={!savingPassword}
                      style={styles.passwordInput}
                    />
                    <Pressable
                      onPress={() => setShowNewPassword((prev) => !prev)}
                      hitSlop={10}>
                      <Ionicons
                        name={
                          showNewPassword ? 'eye-outline' : 'eye-off-outline'
                        }
                        size={20}
                        color={BrandColors.textSecondary}
                      />
                    </Pressable>
                  </View>
                  {passwordErrors.password?.[0] ? (
                    <Text style={styles.fieldErr}>
                      {passwordErrors.password[0]}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Konfirmasi Password Baru</Text>
                  <View
                    style={[
                      styles.passwordRow,
                      passwordErrors.password_confirmation?.length
                        ? styles.inputError
                        : null,
                    ]}>
                    <TextInput
                      value={confirmPassword}
                      onChangeText={(t) => {
                        setConfirmPassword(t);
                        if (passwordErrors.password_confirmation) {
                          setPasswordErrors((prev) => ({
                            ...prev,
                            password_confirmation: [],
                          }));
                        }
                      }}
                      placeholder="Ulangi password baru"
                      placeholderTextColor={BrandColors.textMuted}
                      secureTextEntry={!showConfirmPassword}
                      autoCapitalize="none"
                      editable={!savingPassword}
                      onSubmitEditing={handleUpdatePassword}
                      style={styles.passwordInput}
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
                        size={20}
                        color={BrandColors.textSecondary}
                      />
                    </Pressable>
                  </View>
                  {passwordErrors.password_confirmation?.[0] ? (
                    <Text style={styles.fieldErr}>
                      {passwordErrors.password_confirmation[0]}
                    </Text>
                  ) : null}
                </View>

                <Pressable
                  onPress={handleUpdatePassword}
                  disabled={savingPassword}
                  style={({ pressed }) => [
                    styles.saveBtnWrap,
                    (pressed || savingPassword) && styles.pressed,
                  ]}>
                  <LinearGradient
                    colors={Gradients.brandButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.saveBtn}>
                    {savingPassword ? (
                      <ActivityIndicator color={BrandColors.textOnPrimary} />
                    ) : (
                      <Text style={styles.saveBtnText}>Update Password</Text>
                    )}
                  </LinearGradient>
                </Pressable>
              </View>
            </View>
          </ScrollView>

          {/* Bottom Sheet Edit Nama & Email (PATCH /api/profile) */}
          {editVisible ? (
            <Animated.View
              entering={FadeIn.duration(180)}
              style={[
                styles.sheetOverlay,
                { paddingBottom: editKeyboardHeight },
              ]}>
              <Pressable
                style={styles.sheetBackdrop}
                onPress={() => setEditVisible(false)}
              />

              <Animated.View
                entering={SlideInDown.duration(240)}
                style={styles.sheetCard}>
                <View style={styles.sheetHandle} />

                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetTitle}>Edit Profil</Text>
                  <Pressable
                    onPress={() => setEditVisible(false)}
                    style={styles.sheetCloseBtn}
                    hitSlop={8}>
                    <Ionicons
                      name="close"
                      size={20}
                      color={BrandColors.textSecondary}
                    />
                  </Pressable>
                </View>

                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.formGap}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Nama Lengkap</Text>
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="Masukkan nama lengkap"
                      placeholderTextColor={BrandColors.textMuted}
                      style={[
                        styles.textInput,
                        profileErrors.name?.length ? styles.inputError : null,
                      ]}
                    />
                    {profileErrors.name?.[0] ? (
                      <Text style={styles.fieldErr}>
                        {profileErrors.name[0]}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Email</Text>
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="email@contoh.com"
                      placeholderTextColor={BrandColors.textMuted}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      style={[
                        styles.textInput,
                        profileErrors.email?.length ? styles.inputError : null,
                      ]}
                    />
                    {profileErrors.email?.[0] ? (
                      <Text style={styles.fieldErr}>
                        {profileErrors.email[0]}
                      </Text>
                    ) : null}
                  </View>

                  <Pressable
                    onPress={handleSaveProfile}
                    disabled={savingProfile}
                    style={({ pressed }) => [
                      styles.saveBtnWrap,
                      (pressed || savingProfile) && styles.pressed,
                    ]}>
                    <LinearGradient
                      colors={Gradients.brandButton}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.saveBtn}>
                      {savingProfile ? (
                        <ActivityIndicator color={BrandColors.textOnPrimary} />
                      ) : (
                        <Text style={styles.saveBtnText}>Simpan Perubahan</Text>
                      )}
                    </LinearGradient>
                  </Pressable>
                </ScrollView>
              </Animated.View>
            </Animated.View>
          ) : null}
          <PopupModalHost />
        </View>
      </SafeAreaProvider>
    </Modal>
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
  headerSpacing: {
    paddingBottom: 34,
  },
  headerContent: {
    paddingTop: 14,
    gap: 16,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: BrandColors.surfaceGlass,
    borderWidth: 1,
    borderColor: BrandColors.borderGlass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIconSpacer: {
    width: 40,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  profileHero: {
    alignItems: 'center',
    gap: 5,
  },
  avatarWrap: {
    position: 'relative',
    marginBottom: 4,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: BrandColors.surfaceGlassFocused,
    borderWidth: 2.5,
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
    fontSize: 30,
    fontWeight: '700',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: BrandColors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  userEmail: {
    fontSize: 13,
    color: BrandColors.textOnPrimaryMuted,
  },
  heroBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  rolePill: {
    backgroundColor: BrandColors.surfaceGlassFocused,
    borderWidth: 1,
    borderColor: BrandColors.borderGlass,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  deletePhotoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(254, 202, 202, 0.8)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  rolePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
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
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.textPrimary,
  },
  cardSubtitle: {
    fontSize: 12,
    color: BrandColors.textSecondary,
  },
  editChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: BrandColors.primaryTint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  editChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: BrandColors.primary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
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
  passwordCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  passwordIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: BrandColors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passwordHeaderText: {
    flex: 1,
    gap: 2,
  },
  formGap: {
    gap: 12,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: BrandColors.textPrimary,
  },
  textInput: {
    height: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
    backgroundColor: BrandColors.primaryTint,
    paddingHorizontal: 14,
    fontSize: 14,
    color: BrandColors.textPrimary,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
    backgroundColor: BrandColors.primaryTint,
    paddingHorizontal: 14,
  },
  passwordInput: {
    flex: 1,
    fontSize: 14,
    color: BrandColors.textPrimary,
    paddingVertical: 0,
  },
  inputError: {
    borderColor: BrandColors.error,
  },
  fieldErr: {
    fontSize: 12,
    color: BrandColors.error,
  },
  saveBtnWrap: {
    marginTop: 4,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  saveBtn: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  sheetOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 50,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.28)',
  },
  sheetBackdrop: {
    flex: 1,
  },
  sheetCard: {
    maxHeight: '86%',
    backgroundColor: BrandColors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 28,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 99,
    backgroundColor: BrandColors.borderSoft,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: BrandColors.textPrimary,
  },
  sheetCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BrandColors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
