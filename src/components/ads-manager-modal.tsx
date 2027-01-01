import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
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
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BrandHeader } from '@/components/brand-header';
import { BrandColors, Gradients, Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { usePopup } from '@/context/popup-context';
import { useKeyboardHeight } from '@/hooks/use-keyboard-height';
import {
  ApiError,
  createAd,
  deleteAd,
  listAds,
  updateAd,
  type Ad,
  type PaginationMeta,
  type UploadImageFile,
  type ValidationErrors,
} from '@/lib/api';

type StatusFilter = 'all' | 'active' | 'inactive';

interface AdsManagerModalProps {
  visible: boolean;
  onClose: () => void;
  onChanged?: () => void;
}

function guessMimeType(uri: string, provided?: string | null): string {
  if (provided && provided.startsWith('image/')) {
    return provided;
  }
  const lower = uri.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

function guessFileName(uri: string, mime: string): string {
  const ext =
    mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  const parts = uri.split('/');
  const last = parts[parts.length - 1];
  if (last && /\.(jpe?g|png|webp)$/i.test(last)) {
    return last;
  }
  return `ad-${Date.now()}.${ext}`;
}

export function AdsManagerModal({
  visible,
  onClose,
  onChanged,
}: AdsManagerModalProps) {
  const { token, hasPermission } = useAuth();
  const { showSuccess, showError, showConfirm } = usePopup();

  const canCreate = hasPermission('ads.create');
  const canUpdate = hasPermission('ads.update');
  const canDelete = hasPermission('ads.delete');

  const [ads, setAds] = useState<Ad[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  // Bottom sheet form state
  const [formVisible, setFormVisible] = useState(false);
  const keyboardHeight = useKeyboardHeight(formVisible);
  const [editingAd, setEditingAd] = useState<Ad | null>(null);
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [pickedImage, setPickedImage] = useState<UploadImageFile | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [link, setLink] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});

  const fetchAds = useCallback(
    async (
      targetPage: number,
      targetSearch = search,
      targetFilter = statusFilter
    ) => {
      if (!token) return;
      setLoading(true);
      setListError(null);
      try {
        const res = await listAds(token, {
          page: targetPage,
          search: targetSearch,
          is_active:
            targetFilter === 'active'
              ? 1
              : targetFilter === 'inactive'
                ? 0
                : undefined,
        });
        setAds(res.data);
        setMeta(res.meta);
        setPage(res.meta.current_page);
      } catch (err) {
        setListError(
          err instanceof Error ? err.message : 'Gagal memuat daftar iklan.'
        );
      } finally {
        setLoading(false);
      }
    },
    [token, search, statusFilter]
  );

  useEffect(() => {
    if (visible) {
      fetchAds(1, search, statusFilter);
    } else {
      setFormVisible(false);
      setEditingAd(null);
      setFieldErrors({});
    }
  }, [visible, statusFilter]);

  const handleSearchSubmit = () => {
    fetchAds(1, search, statusFilter);
  };

  const openCreateForm = () => {
    setEditingAd(null);
    setCategory('Pengumuman');
    setTitle('');
    setSummary('');
    setPickedImage(null);
    setExistingImageUrl(null);
    setLink('');
    setIsActive(true);
    setFieldErrors({});
    setFormVisible(true);
  };

  const openEditForm = (target: Ad) => {
    setEditingAd(target);
    setCategory(target.category);
    setTitle(target.title ?? '');
    setSummary(target.summary ?? '');
    setPickedImage(null);
    setExistingImageUrl(target.image);
    setLink(target.link ?? '');
    setIsActive(target.is_active);
    setFieldErrors({});
    setFormVisible(true);
  };

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showError(
        'Izin Diperlukan',
        'Izinkan akses galeri foto untuk memilih gambar banner iklan.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 7],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) {
      return;
    }

    const asset = result.assets[0];
    const mime = guessMimeType(asset.uri, asset.mimeType);
    const fileName = asset.fileName ?? guessFileName(asset.uri, mime);

    setPickedImage({
      uri: asset.uri,
      name: fileName,
      type: mime,
      webFile: asset.file,
    });
    if (fieldErrors.image) {
      setFieldErrors((prev) => ({ ...prev, image: [] }));
    }
  };

  const handleSave = async () => {
    if (!token) return;
    const nextErrors: ValidationErrors = {};

    if (!category.trim()) nextErrors.category = ['Kategori wajib diisi.'];
    if (!editingAd && !pickedImage) {
      nextErrors.image = ['Pilih gambar banner terlebih dahulu.'];
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSaving(true);
    setFieldErrors({});

    try {
      if (editingAd) {
        await updateAd(token, editingAd.id, {
          category: category.trim(),
          title: title.trim() || null,
          summary: summary.trim() || null,
          ...(pickedImage ? { image: pickedImage } : {}),
          link: link.trim() || null,
          is_active: isActive,
        });
        setFormVisible(false);
        await fetchAds(page);
        onChanged?.();
        showSuccess('Berhasil', 'Iklan berhasil diperbarui.');
      } else {
        await createAd(token, {
          category: category.trim(),
          title: title.trim() || null,
          summary: summary.trim() || null,
          image: pickedImage!,
          link: link.trim() || null,
          is_active: isActive,
        });
        setFormVisible(false);
        await fetchAds(1);
        onChanged?.();
        showSuccess('Berhasil', 'Iklan baru berhasil ditambahkan.');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setFieldErrors(err.errors);
        showError('Gagal Menyimpan', err.message);
      } else {
        showError('Gagal Menyimpan', 'Terjadi kesalahan saat menyimpan iklan.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (target: Ad) => {
    if (!token) return;
    const label = target.title?.trim() || target.category;
    showConfirm({
      type: 'warning',
      title: 'Hapus Iklan',
      message: `Yakin ingin menghapus iklan "${label}"?`,
      confirmText: 'Hapus',
      cancelText: 'Batal',
      destructive: true,
      onConfirm: async () => {
        try {
          await deleteAd(token, target.id);
          await fetchAds(page);
          onChanged?.();
          showSuccess('Berhasil', 'Iklan telah dihapus.');
        } catch (err) {
          showError(
            'Gagal Menghapus',
            err instanceof Error ? err.message : 'Tidak dapat menghapus iklan.'
          );
        }
      },
    });
  };

  const previewUri = pickedImage?.uri ?? existingImageUrl;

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
                <Text style={styles.headerTitle}>Kelola Iklan</Text>
                {meta ? (
                  <Text style={styles.headerSubtitle}>
                    Total {meta.total} iklan
                  </Text>
                ) : null}
              </View>
              {canCreate ? (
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
              ) : (
                <View style={styles.headerIconSpacer} />
              )}
            </View>
          </BrandHeader>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            {/* Search & Filter */}
            <View style={styles.filterBlock}>
              <View style={styles.searchBar}>
                <Ionicons
                  name="search-outline"
                  size={18}
                  color={BrandColors.textMuted}
                />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  onSubmitEditing={handleSearchSubmit}
                  returnKeyType="search"
                  placeholder="Cari judul atau kategori..."
                  placeholderTextColor={BrandColors.textMuted}
                  style={styles.searchInput}
                />
                {search.length > 0 ? (
                  <Pressable
                    onPress={() => {
                      setSearch('');
                      fetchAds(1, '', statusFilter);
                    }}
                    hitSlop={8}>
                    <Ionicons
                      name="close-circle"
                      size={18}
                      color={BrandColors.textMuted}
                    />
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.filterChips}>
                {(
                  [
                    { key: 'all', label: 'Semua' },
                    { key: 'active', label: 'Aktif' },
                    { key: 'inactive', label: 'Nonaktif' },
                  ] as const
                ).map((chip) => {
                  const active = statusFilter === chip.key;
                  return (
                    <Pressable
                      key={chip.key}
                      onPress={() => setStatusFilter(chip.key)}
                      style={[
                        styles.filterChip,
                        active && styles.filterChipActive,
                      ]}>
                      <Text
                        style={[
                          styles.filterChipText,
                          active && styles.filterChipTextActive,
                        ]}>
                        {chip.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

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
                  onPress={() => fetchAds(page)}
                  style={styles.retryBtn}>
                  <Text style={styles.retryText}>Coba Lagi</Text>
                </Pressable>
              </View>
            ) : ads.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons
                  name="megaphone-outline"
                  size={32}
                  color={BrandColors.primarySoft}
                />
                <Text style={styles.emptyTitle}>Belum ada iklan</Text>
              </View>
            ) : (
              <View style={styles.listGap}>
                {ads.map((item) => (
                  <View key={item.id} style={styles.adCard}>
                    <Image
                      source={{ uri: item.image }}
                      style={styles.adThumb}
                      contentFit="cover"
                    />
                    <View style={styles.adBody}>
                      <View style={styles.adTopRow}>
                        <View style={styles.catBadge}>
                          <Text style={styles.catBadgeText}>
                            {item.category}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.statusBadge,
                            item.is_active
                              ? styles.statusActive
                              : styles.statusInactive,
                          ]}>
                          <Text
                            style={[
                              styles.statusText,
                              item.is_active
                                ? styles.statusTextActive
                                : styles.statusTextInactive,
                            ]}>
                            {item.is_active ? 'Aktif' : 'Nonaktif'}
                          </Text>
                        </View>
                      </View>

                      {item.title ? (
                        <Text style={styles.adTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                      ) : null}
                      {item.summary ? (
                        <Text style={styles.adSummary} numberOfLines={2}>
                          {item.summary}
                        </Text>
                      ) : null}

                      <View style={styles.adFooter}>
                        <Text style={styles.adMeta}>{item.date}</Text>
                        <View style={styles.rowActions}>
                          {canUpdate ? (
                            <Pressable
                              onPress={() => openEditForm(item)}
                              style={styles.actionIconBtn}
                              hitSlop={6}>
                              <Ionicons
                                name="create-outline"
                                size={18}
                                color={BrandColors.primary}
                              />
                            </Pressable>
                          ) : null}
                          {canDelete ? (
                            <Pressable
                              onPress={() => handleDelete(item)}
                              style={[
                                styles.actionIconBtn,
                                styles.deleteIconBtn,
                              ]}
                              hitSlop={6}>
                              <Ionicons
                                name="trash-outline"
                                size={17}
                                color={BrandColors.error}
                              />
                            </Pressable>
                          ) : null}
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {meta && meta.last_page > 1 ? (
              <View style={styles.paginationRow}>
                <Pressable
                  onPress={() => fetchAds(page - 1)}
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
                  onPress={() => fetchAds(page + 1)}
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

          {/* Bottom Sheet Putih Bersih: Tambah / Edit Iklan (Upload Gambar) */}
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
                    {editingAd ? 'Edit Iklan' : 'Tambah Iklan'}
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
                  {/* Upload Gambar dari Galeri */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>
                      Gambar Banner (JPG/PNG/WebP, maks. 2 MB)
                    </Text>
                    <Pressable
                      onPress={handlePickImage}
                      disabled={saving}
                      style={[
                        styles.uploadBox,
                        fieldErrors.image?.length ? styles.inputError : null,
                      ]}>
                      {previewUri ? (
                        <View style={styles.previewContainer}>
                          <Image
                            source={{ uri: previewUri }}
                            style={styles.previewImage}
                            contentFit="cover"
                          />
                          <View style={styles.changePhotoBadge}>
                            <Ionicons
                              name="camera-outline"
                              size={14}
                              color={BrandColors.textOnPrimary}
                            />
                            <Text style={styles.changePhotoText}>
                              Ganti Gambar
                            </Text>
                          </View>
                        </View>
                      ) : (
                        <View style={styles.uploadEmpty}>
                          <View style={styles.uploadIconCircle}>
                            <Ionicons
                              name="cloud-upload-outline"
                              size={24}
                              color={BrandColors.primary}
                            />
                          </View>
                          <Text style={styles.uploadTitle}>
                            Pilih Gambar dari Galeri
                          </Text>
                          <Text style={styles.uploadHint}>
                            Ketuk untuk memilih foto banner
                          </Text>
                        </View>
                      )}
                    </Pressable>
                    {fieldErrors.image?.[0] ? (
                      <Text style={styles.fieldErr}>
                        {fieldErrors.image[0]}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Kategori</Text>
                    <TextInput
                      value={category}
                      onChangeText={setCategory}
                      placeholder="Contoh: Pengumuman, Promo, Tips"
                      placeholderTextColor={BrandColors.textMuted}
                      style={[
                        styles.textInput,
                        fieldErrors.category?.length ? styles.inputError : null,
                      ]}
                    />
                    {fieldErrors.category?.[0] ? (
                      <Text style={styles.fieldErr}>
                        {fieldErrors.category[0]}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Judul (opsional)</Text>
                    <TextInput
                      value={title}
                      onChangeText={setTitle}
                      placeholder="Judul banner iklan (opsional)"
                      placeholderTextColor={BrandColors.textMuted}
                      style={[
                        styles.textInput,
                        fieldErrors.title?.length ? styles.inputError : null,
                      ]}
                    />
                    {fieldErrors.title?.[0] ? (
                      <Text style={styles.fieldErr}>
                        {fieldErrors.title[0]}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Ringkasan (opsional)</Text>
                    <TextInput
                      value={summary}
                      onChangeText={setSummary}
                      placeholder="Deskripsi singkat banner (opsional)"
                      placeholderTextColor={BrandColors.textMuted}
                      multiline
                      numberOfLines={2}
                      style={[
                        styles.textInput,
                        styles.multilineInput,
                        fieldErrors.summary?.length ? styles.inputError : null,
                      ]}
                    />
                    {fieldErrors.summary?.[0] ? (
                      <Text style={styles.fieldErr}>
                        {fieldErrors.summary[0]}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>URL Link (opsional)</Text>
                    <TextInput
                      value={link}
                      onChangeText={setLink}
                      placeholder="https://example.com/promo"
                      placeholderTextColor={BrandColors.textMuted}
                      autoCapitalize="none"
                      keyboardType="url"
                      style={[
                        styles.textInput,
                        fieldErrors.link?.length ? styles.inputError : null,
                      ]}
                    />
                    {fieldErrors.link?.[0] ? (
                      <Text style={styles.fieldErr}>{fieldErrors.link[0]}</Text>
                    ) : null}
                  </View>

                  <View style={styles.statusRow}>
                    <View style={styles.statusTextGroup}>
                      <Text style={styles.inputLabel}>Status Tayang</Text>
                      <Text style={styles.statusHint}>
                        {isActive
                          ? 'Iklan akan tampil di beranda'
                          : 'Iklan disembunyikan dari beranda'}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => setIsActive((prev) => !prev)}
                      hitSlop={8}>
                      <View
                        style={[
                          styles.toggleTrack,
                          isActive && styles.toggleTrackActive,
                        ]}>
                        <View
                          style={[
                            styles.toggleThumb,
                            isActive && styles.toggleThumbActive,
                          ]}
                        />
                      </View>
                    </Pressable>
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
                          {editingAd ? 'Simpan Perubahan' : 'Tambah Iklan'}
                        </Text>
                      )}
                    </LinearGradient>
                  </Pressable>
                </ScrollView>
              </Animated.View>
            </Animated.View>
          ) : null}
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
  headerIconSpacer: {
    width: 40,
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
    gap: 14,
  },
  filterBlock: {
    gap: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
    backgroundColor: BrandColors.white,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: BrandColors.textPrimary,
    paddingVertical: 0,
  },
  filterChips: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: BrandColors.white,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
  },
  filterChipActive: {
    backgroundColor: BrandColors.primary,
    borderColor: BrandColors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandColors.textSecondary,
  },
  filterChipTextActive: {
    color: BrandColors.textOnPrimary,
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
  listGap: {
    gap: 12,
  },
  adCard: {
    backgroundColor: BrandColors.white,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  adThumb: {
    width: '100%',
    height: 112,
    backgroundColor: BrandColors.primaryLight,
  },
  adBody: {
    padding: 14,
    gap: 6,
  },
  adTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  catBadge: {
    backgroundColor: BrandColors.primaryTint,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  catBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: BrandColors.primary,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  statusActive: {
    backgroundColor: BrandColors.successBg,
  },
  statusInactive: {
    backgroundColor: BrandColors.errorBg,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusTextActive: {
    color: BrandColors.success,
  },
  statusTextInactive: {
    color: BrandColors.error,
  },
  adTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.textPrimary,
  },
  adSummary: {
    fontSize: 12,
    color: BrandColors.textSecondary,
    lineHeight: 17,
  },
  adFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  adMeta: {
    fontSize: 11,
    color: BrandColors.textMuted,
    fontWeight: '500',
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
    maxHeight: '88%',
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
  sheetFormContent: {
    gap: 12,
    paddingBottom: 12,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandColors.textPrimary,
  },
  uploadBox: {
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: BrandColors.primarySoft,
    backgroundColor: BrandColors.primaryTint,
    overflow: 'hidden',
  },
  previewContainer: {
    width: '100%',
    height: 136,
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  changePhotoBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  changePhotoText: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandColors.textOnPrimary,
  },
  uploadEmpty: {
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
  },
  uploadIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: BrandColors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: BrandColors.primaryStrong,
  },
  uploadHint: {
    fontSize: 12,
    color: BrandColors.textSecondary,
  },
  textInput: {
    height: 46,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: BrandColors.borderSoft,
    backgroundColor: BrandColors.primaryTint,
    paddingHorizontal: 14,
    fontSize: 14,
    color: BrandColors.textPrimary,
  },
  multilineInput: {
    height: 76,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: BrandColors.error,
  },
  fieldErr: {
    fontSize: 11,
    color: BrandColors.error,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 4,
  },
  statusTextGroup: {
    flex: 1,
    gap: 2,
  },
  statusHint: {
    fontSize: 12,
    color: BrandColors.textSecondary,
  },
  toggleTrack: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#CBD5E1',
    padding: 3,
    justifyContent: 'center',
  },
  toggleTrackActive: {
    backgroundColor: BrandColors.primary,
  },
  toggleThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: BrandColors.white,
    alignSelf: 'flex-start',
  },
  toggleThumbActive: {
    alignSelf: 'flex-end',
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
