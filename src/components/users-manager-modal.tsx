import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';

import { BrandHeader } from '@/components/brand-header';
import { BrandColors, Gradients, Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { PopupModalHost, usePopup } from '@/context/popup-context';
import { useKeyboardHeight } from '@/hooks/use-keyboard-height';
import {
  ApiError,
  createUser,
  deleteUser,
  listRoles,
  listUsers,
  updateUser,
  type PaginationMeta,
  type RoleItem,
  type User,
  type UserRole,
  type ValidationErrors,
} from '@/lib/api';

const DEFAULT_ROLES: { name: UserRole; label: string }[] = [
  { name: 'user', label: 'User' },
  { name: 'superadmin', label: 'Superadmin' },
];

interface UsersManagerModalProps {
  visible: boolean;
  onClose: () => void;
}

export function UsersManagerModal({
  visible,
  onClose,
}: UsersManagerModalProps) {
  const { token, user: currentUser, refreshUser } = useAuth();
  const { showSuccess, showError, showConfirm } = usePopup();

  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] =
    useState<Pick<RoleItem, 'name' | 'label'>[]>(DEFAULT_ROLES);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  // Bottom sheet form state (Create / Edit)
  const [formVisible, setFormVisible] = useState(false);
  const keyboardHeight = useKeyboardHeight(formVisible);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});

  const fetchUsers = useCallback(
    async (targetPage: number) => {
      if (!token) return;
      setLoading(true);
      setListError(null);
      try {
        const res = await listUsers(token, targetPage);
        setUsers(res.data);
        setMeta(res.meta);
        setPage(res.meta.current_page);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal memuat daftar pengguna.';
        setListError(msg);
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (visible) {
      fetchUsers(1);
      if (token) {
        listRoles(token)
          .then((res) => {
            if (res.data?.length) {
              setRoles(res.data);
            }
          })
          .catch(() => {
            // Fallback to DEFAULT_ROLES
          });
      }
    } else {
      setFormVisible(false);
      setEditingUser(null);
      setFieldErrors({});
    }
  }, [visible, fetchUsers, token]);

  const openCreateForm = () => {
    setEditingUser(null);
    setName('');
    setEmail('');
    setRole('user');
    setPassword('');
    setPasswordConfirmation('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setFieldErrors({});
    setFormVisible(true);
  };

  const openEditForm = (target: User) => {
    setEditingUser(target);
    setName(target.name);
    setEmail(target.email);
    setRole(target.role ?? 'user');
    setPassword('');
    setPasswordConfirmation('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setFieldErrors({});
    setFormVisible(true);
  };

  const handleSave = async () => {
    if (!token) return;
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const nextErrors: ValidationErrors = {};

    if (!trimmedName) nextErrors.name = ['Nama wajib diisi.'];
    if (!trimmedEmail) nextErrors.email = ['Email wajib diisi.'];

    if (!editingUser) {
      if (password.length < 8) {
        nextErrors.password = ['Password minimal 8 karakter.'];
      }
      if (password !== passwordConfirmation) {
        nextErrors.password_confirmation = ['Konfirmasi password tidak cocok.'];
      }
    } else if (password.length > 0) {
      if (password.length < 8) {
        nextErrors.password = ['Password minimal 8 karakter.'];
      }
      if (password !== passwordConfirmation) {
        nextErrors.password_confirmation = ['Konfirmasi password tidak cocok.'];
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSaving(true);
    setFieldErrors({});

    try {
      if (editingUser) {
        await updateUser(token, editingUser.id, {
          name: trimmedName,
          email: trimmedEmail,
          role,
          ...(password
            ? { password, password_confirmation: passwordConfirmation }
            : {}),
        });
        if (currentUser?.id === editingUser.id) {
          await refreshUser().catch(() => {});
        }
        setFormVisible(false);
        await fetchUsers(page);
        showSuccess('Berhasil', 'Data pengguna berhasil diperbarui.');
      } else {
        await createUser(token, {
          name: trimmedName,
          email: trimmedEmail,
          role,
          password,
          password_confirmation: passwordConfirmation,
        });
        setFormVisible(false);
        await fetchUsers(page);
        showSuccess('Berhasil', 'Pengguna baru berhasil ditambahkan.');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setFieldErrors(err.errors);
        showError('Gagal Menyimpan', err.message);
      } else {
        showError('Gagal Menyimpan', 'Terjadi kesalahan saat menyimpan data.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (target: User) => {
    if (!token) return;
    showConfirm({
      type: 'warning',
      title: 'Hapus Pengguna',
      message: `Yakin ingin menghapus ${target.name} (${target.email})?`,
      confirmText: 'Hapus',
      cancelText: 'Batal',
      destructive: true,
      onConfirm: async () => {
        try {
          await deleteUser(token, target.id);
          await fetchUsers(page);
          showSuccess('Berhasil', `Pengguna ${target.name} telah dihapus.`);
        } catch (err) {
          showError(
            'Gagal Menghapus',
            err instanceof Error
              ? err.message
              : 'Tidak dapat menghapus pengguna.'
          );
        }
      },
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={() => {
        if (formVisible) {
          setFormVisible(false);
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
              <View style={styles.headerCenter}>
                <Text style={styles.headerTitle}>Kelola Pengguna</Text>
                {meta ? (
                  <Text style={styles.headerSubtitle}>
                    Total {meta.total} pengguna
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={openCreateForm}
                style={styles.headerIconBtn}
                hitSlop={8}>
                <Ionicons
                  name="add"
                  size={22}
                  color={BrandColors.textOnPrimary}
                />
              </Pressable>
            </View>
          </BrandHeader>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            {loading ? (
              <ActivityIndicator
                color={BrandColors.primary}
                size="large"
                style={styles.loader}
              />
            ) : listError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{listError}</Text>
                <Pressable
                  onPress={() => fetchUsers(page)}
                  style={styles.retryBtn}>
                  <Text style={styles.retryText}>Coba Lagi</Text>
                </Pressable>
              </View>
            ) : users.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons
                  name="people-outline"
                  size={32}
                  color={BrandColors.primarySoft}
                />
                <Text style={styles.emptyTitle}>Belum ada pengguna</Text>
              </View>
            ) : (
              <View style={styles.listCard}>
                {users.map((item, idx) => {
                  const isSelf = currentUser?.id === item.id;
                  return (
                    <View
                      key={item.id}
                      style={[
                        styles.userRow,
                        idx > 0 && styles.userRowBorder,
                      ]}>
                      <View style={styles.userAvatar}>
                        {item.avatar ? (
                          <Image
                            source={{ uri: item.avatar }}
                            style={styles.userAvatarImage}
                            contentFit="cover"
                            transition={200}
                          />
                        ) : (
                          <Text style={styles.userAvatarText}>
                            {item.name.trim().charAt(0).toUpperCase() || 'U'}
                          </Text>
                        )}
                      </View>
                      <View style={styles.userInfo}>
                        <View style={styles.userNameRow}>
                          <Text style={styles.userName} numberOfLines={1}>
                            {item.name}
                          </Text>
                          {item.role ? (
                            <View
                              style={[
                                styles.roleBadge,
                                item.role === 'superadmin' &&
                                  styles.roleBadgeAdmin,
                              ]}>
                              <Text
                                style={[
                                  styles.roleBadgeText,
                                  item.role === 'superadmin' &&
                                    styles.roleBadgeTextAdmin,
                                ]}>
                                {item.role === 'superadmin'
                                  ? 'Superadmin'
                                  : 'User'}
                              </Text>
                            </View>
                          ) : null}
                          {isSelf ? (
                            <View style={styles.selfBadge}>
                              <Text style={styles.selfBadgeText}>Anda</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.userEmail} numberOfLines={1}>
                          {item.email}
                        </Text>
                      </View>
                      <View style={styles.rowActions}>
                        <Pressable
                          onPress={() => openEditForm(item)}
                          style={styles.actionIconBtn}
                          hitSlop={6}>
                          <Ionicons
                            name="create-outline"
                            size={19}
                            color={BrandColors.primary}
                          />
                        </Pressable>
                        {!isSelf ? (
                          <Pressable
                            onPress={() => handleDelete(item)}
                            style={[styles.actionIconBtn, styles.deleteIconBtn]}
                            hitSlop={6}>
                            <Ionicons
                              name="trash-outline"
                              size={18}
                              color={BrandColors.error}
                            />
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {meta && meta.last_page > 1 ? (
              <View style={styles.paginationRow}>
                <Pressable
                  onPress={() => fetchUsers(page - 1)}
                  disabled={page <= 1 || loading}
                  style={[
                    styles.pageBtn,
                    (page <= 1 || loading) && styles.pageBtnDisabled,
                  ]}>
                  <Text style={styles.pageBtnText}>Sebelumnya</Text>
                </Pressable>
                <Text style={styles.pageIndicator}>
                  Hal {meta.current_page} / {meta.last_page}
                </Text>
                <Pressable
                  onPress={() => fetchUsers(page + 1)}
                  disabled={page >= meta.last_page || loading}
                  style={[
                    styles.pageBtn,
                    (page >= meta.last_page || loading) &&
                      styles.pageBtnDisabled,
                  ]}>
                  <Text style={styles.pageBtnText}>Berikutnya</Text>
                </Pressable>
              </View>
            ) : null}
          </ScrollView>

          {/* Bottom Sheet Putih Bersih: Tambah / Edit Pengguna (tanpa nested Modal) */}
          {formVisible ? (
            <Animated.View
              entering={FadeIn.duration(180)}
              style={[styles.sheetOverlay, { paddingBottom: keyboardHeight }]}>
              <Pressable
                style={styles.sheetBackdrop}
                onPress={() => setFormVisible(false)}
              />

              <Animated.View
                entering={SlideInDown.duration(240)}
                style={styles.sheetCard}>
                <View style={styles.sheetHandle} />

                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetTitle}>
                    {editingUser ? 'Edit Pengguna' : 'Tambah Pengguna'}
                  </Text>
                  <Pressable
                    onPress={() => setFormVisible(false)}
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
                  contentContainerStyle={styles.sheetFormContent}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Nama Lengkap</Text>
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="Masukkan nama lengkap"
                      placeholderTextColor={BrandColors.textMuted}
                      style={[
                        styles.textInput,
                        fieldErrors.name?.length ? styles.inputError : null,
                      ]}
                    />
                    {fieldErrors.name?.[0] ? (
                      <Text style={styles.fieldErr}>{fieldErrors.name[0]}</Text>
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
                        fieldErrors.email?.length ? styles.inputError : null,
                      ]}
                    />
                    {fieldErrors.email?.[0] ? (
                      <Text style={styles.fieldErr}>
                        {fieldErrors.email[0]}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Role</Text>
                    <View style={styles.roleSelectorRow}>
                      {roles.map((r) => {
                        const active = role === r.name;
                        return (
                          <Pressable
                            key={r.name}
                            onPress={() => setRole(r.name)}
                            style={[
                              styles.roleOption,
                              active && styles.roleOptionActive,
                            ]}>
                            <Text
                              style={[
                                styles.roleOptionText,
                                active && styles.roleOptionTextActive,
                              ]}>
                              {r.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    {fieldErrors.role?.[0] ? (
                      <Text style={styles.fieldErr}>{fieldErrors.role[0]}</Text>
                    ) : null}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>
                      {editingUser
                        ? 'Password Baru (opsional)'
                        : 'Password (min. 8 karakter)'}
                    </Text>
                    <View
                      style={[
                        styles.passwordRow,
                        fieldErrors.password?.length ? styles.inputError : null,
                      ]}>
                      <TextInput
                        value={password}
                        onChangeText={setPassword}
                        placeholder="Masukkan password"
                        placeholderTextColor={BrandColors.textMuted}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        style={styles.passwordInput}
                      />
                      <Pressable
                        onPress={() => setShowPassword((prev) => !prev)}
                        hitSlop={10}>
                        <Ionicons
                          name={
                            showPassword ? 'eye-outline' : 'eye-off-outline'
                          }
                          size={20}
                          color={BrandColors.textSecondary}
                        />
                      </Pressable>
                    </View>
                    {fieldErrors.password?.[0] ? (
                      <Text style={styles.fieldErr}>
                        {fieldErrors.password[0]}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Konfirmasi Password</Text>
                    <View
                      style={[
                        styles.passwordRow,
                        fieldErrors.password_confirmation?.length
                          ? styles.inputError
                          : null,
                      ]}>
                      <TextInput
                        value={passwordConfirmation}
                        onChangeText={setPasswordConfirmation}
                        placeholder="Ulangi password"
                        placeholderTextColor={BrandColors.textMuted}
                        secureTextEntry={!showConfirmPassword}
                        autoCapitalize="none"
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
                    {fieldErrors.password_confirmation?.[0] ? (
                      <Text style={styles.fieldErr}>
                        {fieldErrors.password_confirmation[0]}
                      </Text>
                    ) : null}
                  </View>

                  <Pressable
                    onPress={handleSave}
                    disabled={saving}
                    style={({ pressed }) => [
                      styles.saveBtnWrap,
                      (pressed || saving) && styles.pressed,
                    ]}>
                    <LinearGradient
                      colors={Gradients.brandButton}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.saveBtn}>
                      {saving ? (
                        <ActivityIndicator color={BrandColors.textOnPrimary} />
                      ) : (
                        <Text style={styles.saveBtnText}>
                          {editingUser ? 'Simpan Perubahan' : 'Tambah Pengguna'}
                        </Text>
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

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BrandColors.primaryTint,
  },
  headerSpacing: {
    paddingBottom: 26,
  },
  headerContent: {
    paddingTop: 14,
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
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: BrandColors.textOnPrimaryMuted,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 16,
  },
  loader: {
    marginTop: 40,
  },
  errorBox: {
    backgroundColor: BrandColors.errorBg,
    borderRadius: Radius.lg,
    padding: 16,
    alignItems: 'center',
    gap: 10,
  },
  errorText: {
    fontSize: 13,
    color: BrandColors.error,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: BrandColors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  retryText: {
    color: BrandColors.textOnPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: BrandColors.white,
    borderRadius: Radius.lg,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: BrandColors.textSecondary,
  },
  listCard: {
    backgroundColor: BrandColors.white,
    borderRadius: Radius.lg,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  userRowBorder: {
    borderTopWidth: 1,
    borderTopColor: BrandColors.borderSoft,
  },
  userAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: BrandColors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  userAvatarImage: {
    width: '100%',
    height: '100%',
  },
  userAvatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: BrandColors.primary,
  },
  userInfo: {
    flex: 1,
    gap: 2,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userName: {
    fontSize: 14,
    fontWeight: '700',
    color: BrandColors.textPrimary,
    flexShrink: 1,
  },
  selfBadge: {
    backgroundColor: BrandColors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  selfBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: BrandColors.primaryStrong,
  },
  roleBadge: {
    backgroundColor: BrandColors.primaryTint,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  roleBadgeAdmin: {
    backgroundColor: BrandColors.primary,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: BrandColors.textSecondary,
  },
  roleBadgeTextAdmin: {
    color: BrandColors.textOnPrimary,
  },
  userEmail: {
    fontSize: 12,
    color: BrandColors.textSecondary,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BrandColors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteIconBtn: {
    backgroundColor: BrandColors.errorBg,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  pageBtn: {
    backgroundColor: BrandColors.white,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  pageBtnDisabled: {
    opacity: 0.45,
  },
  pageBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: BrandColors.primary,
  },
  pageIndicator: {
    fontSize: 13,
    fontWeight: '600',
    color: BrandColors.textSecondary,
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
    marginBottom: 16,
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
  sheetFormContent: {
    gap: 13,
    paddingBottom: 8,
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
  roleSelectorRow: {
    flexDirection: 'row',
    gap: 10,
  },
  roleOption: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
    backgroundColor: BrandColors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleOptionActive: {
    borderColor: BrandColors.primary,
    backgroundColor: BrandColors.primaryLight,
  },
  roleOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: BrandColors.textSecondary,
  },
  roleOptionTextActive: {
    color: BrandColors.primaryStrong,
    fontWeight: '700',
  },
  saveBtnWrap: {
    marginTop: 6,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  saveBtn: {
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.textOnPrimary,
  },
  pressed: {
    opacity: 0.8,
  },
});
