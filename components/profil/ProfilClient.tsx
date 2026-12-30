"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  getDailyCache,
  setDailyCache,
  type NonSensitiveProfileCache,
} from "@/lib/client-cache";
import {
  User,
  Mail,
  Save,
  Loader2,
  Shield,
  BriefcaseBusiness,
  IdCard,
  School,
  Camera,
  KeyRound,
  QrCode,
  ImagePlus,
  Trash2,
  Upload,
} from "lucide-react";
import type { UserRole } from "@/types";
import { compressImageFile } from "@/lib/upload-compression";
import {
  DEFAULT_LOGO_PATH,
  setStoredLogoUrl,
} from "@/lib/branding";

interface Props {
  userId: string;
  profile: {
    id: string;
    name: string;
    role: UserRole;
    jabatan?: string | null;
    nip?: string | null;
    nama_sekolah?: string | null;
  } | null;
  email: string;
}

export default function ProfilClient({ userId, profile, email }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(profile?.name ?? "");
  const [jabatan, setJabatan] = useState(profile?.jabatan ?? "");
  const [nip, setNip] = useState(profile?.nip ?? "");
  const [namaSekolah, setNamaSekolah] = useState(profile?.nama_sekolah ?? "");
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingSignature, setUploadingSignature] = useState(false);
  const [deletingSignature, setDeletingSignature] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [deletingLogo, setDeletingLogo] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [signatureError, setSignatureError] = useState("");
  const [logoError, setLogoError] = useState("");
  const [avatarVersion, setAvatarVersion] = useState(Date.now());
  const [avatarVisible, setAvatarVisible] = useState(true);
  const [signatureVersion, setSignatureVersion] = useState(Date.now());
  const [signatureVisible, setSignatureVisible] = useState(true);
  const [signaturePreviewUrl, setSignaturePreviewUrl] = useState<string | null>(null);
  const signaturePreviewRef = useRef<string | null>(null);
  const [logoVersion, setLogoVersion] = useState(Date.now());
  const [logoVisible, setLogoVisible] = useState(true);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const logoPreviewRef = useRef<string | null>(null);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const avatarBaseUrl = supabase.storage
    .from("undangan")
    .getPublicUrl(`${userId}/profile-avatar`).data.publicUrl;

  const signatureBaseUrl = supabase.storage
    .from("undangan")
    .getPublicUrl(`${userId}/profile-signature`).data.publicUrl;

  const logoBaseUrl = supabase.storage
    .from("undangan")
    .getPublicUrl(`${userId}/app-logo`).data.publicUrl;

  useEffect(() => {
    return () => {
      if (signaturePreviewRef.current) {
        URL.revokeObjectURL(signaturePreviewRef.current);
      }
      if (logoPreviewRef.current) {
        URL.revokeObjectURL(logoPreviewRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const cacheKey = `profile_${userId}`;
    if (profile) {
      setDailyCache<NonSensitiveProfileCache>(cacheKey, {
        name: profile.name ?? "",
        jabatan: profile.jabatan ?? "",
        nip: profile.nip ?? "",
        namaSekolah: profile.nama_sekolah ?? "",
      });
      return;
    }

    const cached = getDailyCache<NonSensitiveProfileCache>(cacheKey);
    if (cached) {
      setName((prev) => prev || cached.name);
      setJabatan((prev) => prev || cached.jabatan);
      setNip((prev) => prev || cached.nip);
      setNamaSekolah((prev) => prev || cached.namaSekolah);
    }
  }, [userId, profile]);

  async function handleSave() {
    const cleanName = name.trim();
    if (!cleanName) return;

    setSaving(true);
    setSaveError("");

    try {
      const { error } = await supabase.from("users").upsert(
        {
          id: userId,
          role: "admin",
          name: cleanName,
          jabatan: jabatan.trim(),
          nip: nip.trim(),
          nama_sekolah: namaSekolah.trim(),
        },
        { onConflict: "id" }
      );

      if (error) {
        setSaveError(error.message);
        return;
      }

      setDailyCache<NonSensitiveProfileCache>(`profile_${userId}`, {
        name: cleanName,
        jabatan: jabatan.trim(),
        nip: nip.trim(),
        namaSekolah: namaSekolah.trim(),
      });

      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal menyimpan profil.";
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    if (!picked) return;

    const allowedTypes = ["image/jpeg", "image/png"];
    if (!allowedTypes.includes(picked.type)) {
      setSaveError("Format foto harus JPG atau PNG.");
      e.target.value = "";
      return;
    }

    setUploadingAvatar(true);
    setSaveError("");

    try {
      const optimized = await compressImageFile(picked, {
        maxWidth: 512,
        maxHeight: 512,
        quality: 0.75,
        minBytes: 20 * 1024,
        targetMaxBytes: 100 * 1024,
        outputType: "image/webp",
        forceOutputType: true,
      });

      const { error } = await supabase.storage.from("undangan").upload(
        `${userId}/profile-avatar`,
        optimized.file,
        {
          cacheControl: "31536000",
          upsert: true,
          contentType: optimized.file.type || "image/webp",
        }
      );

      if (error) {
        setSaveError(error.message);
        return;
      }

      setAvatarVisible(true);
      setAvatarVersion(Date.now());
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal mengunggah foto profil.";
      setSaveError(message);
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  }

  async function handleSignatureChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    if (!picked) return;

    const allowedTypes = ["image/jpeg", "image/png"];
    if (!allowedTypes.includes(picked.type)) {
      setSignatureError("Format tanda tangan barcode harus PNG atau JPG.");
      e.target.value = "";
      return;
    }

    setUploadingSignature(true);
    setSignatureError("");

    try {
      const optimized = await compressImageFile(picked, {
        maxWidth: 600,
        maxHeight: 300,
        quality: 0.92,
        minBytes: 15 * 1024,
        targetMaxBytes: 120 * 1024,
        outputType: "image/png",
        forceOutputType: true,
      });

      const { error } = await supabase.storage.from("undangan").upload(
        `${userId}/profile-signature`,
        optimized.file,
        {
          cacheControl: "3600",
          upsert: true,
          contentType: optimized.file.type || "image/png",
        }
      );

      if (error) {
        setSignatureError(error.message);
        return;
      }

      if (signaturePreviewRef.current) {
        URL.revokeObjectURL(signaturePreviewRef.current);
      }
      const nextPreview = URL.createObjectURL(optimized.file);
      signaturePreviewRef.current = nextPreview;
      setSignaturePreviewUrl(nextPreview);
      setSignatureVisible(true);
      setSignatureVersion(Date.now());
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal mengunggah tanda tangan barcode.";
      setSignatureError(message);
    } finally {
      setUploadingSignature(false);
      e.target.value = "";
    }
  }

  async function handleDeleteSignature() {
    setDeletingSignature(true);
    setSignatureError("");
    try {
      const { error } = await supabase.storage
        .from("undangan")
        .remove([`${userId}/profile-signature`]);
      if (error) {
        setSignatureError(error.message);
        return;
      }
      if (signaturePreviewRef.current) {
        URL.revokeObjectURL(signaturePreviewRef.current);
        signaturePreviewRef.current = null;
      }
      setSignaturePreviewUrl(null);
      setSignatureVisible(false);
      router.refresh();
    } finally {
      setDeletingSignature(false);
    }
  }

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    if (!picked) return;

    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
    if (!allowedTypes.includes(picked.type)) {
      setLogoError("Format logo harus PNG, JPG, atau WEBP.");
      e.target.value = "";
      return;
    }

    setUploadingLogo(true);
    setLogoError("");

    try {
      const optimized = await compressImageFile(picked, {
        maxWidth: 512,
        maxHeight: 512,
        quality: 0.92,
        minBytes: 15 * 1024,
        targetMaxBytes: 140 * 1024,
        outputType: "image/png",
        forceOutputType: true,
      });

      const { error } = await supabase.storage.from("undangan").upload(
        `${userId}/app-logo`,
        optimized.file,
        {
          cacheControl: "3600",
          upsert: true,
          contentType: optimized.file.type || "image/png",
        }
      );

      if (error) {
        setLogoError(error.message);
        return;
      }

      if (logoPreviewRef.current) {
        URL.revokeObjectURL(logoPreviewRef.current);
      }
      const nextPreview = URL.createObjectURL(optimized.file);
      logoPreviewRef.current = nextPreview;
      setLogoPreviewUrl(nextPreview);

      const nextVersion = Date.now();
      setLogoVisible(true);
      setLogoVersion(nextVersion);
      setStoredLogoUrl(`${logoBaseUrl}?v=${nextVersion}`);
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal mengunggah logo aplikasi.";
      setLogoError(message);
    } finally {
      setUploadingLogo(false);
      e.target.value = "";
    }
  }

  async function handleDeleteLogo() {
    setDeletingLogo(true);
    setLogoError("");
    try {
      const { error } = await supabase.storage
        .from("undangan")
        .remove([`${userId}/app-logo`]);
      if (error) {
        setLogoError(error.message);
        return;
      }
      if (logoPreviewRef.current) {
        URL.revokeObjectURL(logoPreviewRef.current);
        logoPreviewRef.current = null;
      }
      setLogoPreviewUrl(null);
      setLogoVisible(false);
      setStoredLogoUrl(null);
      router.refresh();
    } finally {
      setDeletingLogo(false);
    }
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);

    if (newPassword.length < 6) {
      setPasswordMsg({ type: "err", text: "Password minimal 6 karakter." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: "err", text: "Konfirmasi password tidak cocok." });
      return;
    }

    setUpdatingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setUpdatingPassword(false);

    if (error) {
      setPasswordMsg({ type: "err", text: error.message });
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setPasswordMsg({ type: "ok", text: "Password berhasil diperbarui." });
  }

  return (
    <div className="px-4 md:px-6 pt-3 md:pt-4 pb-6 lg:grid lg:grid-cols-[310px_minmax(0,1fr)] lg:items-start gap-4 space-y-3 lg:space-y-0">
      <div className="card p-3.5 sm:p-5 flex flex-row lg:flex-col items-center gap-3.5 lg:gap-0 lg:py-5">
        <div className="flex flex-col items-center shrink-0">
          <div className="relative w-14 h-14 lg:w-20 lg:h-20 rounded-2xl lg:rounded-3xl overflow-hidden lg:mb-2 shadow-float bg-gradient-to-br from-primary-400 to-primary-600">
            <span className="absolute inset-0 flex items-center justify-center text-xl lg:text-3xl font-display font-bold text-white">
              {(name || email || "A").charAt(0).toUpperCase()}
            </span>
            {avatarVisible && (
              <Image
                src={`${avatarBaseUrl}?v=${avatarVersion}`}
                alt="Foto profil"
                fill
                sizes="80px"
                unoptimized
                className="object-cover"
                onError={() => setAvatarVisible(false)}
              />
            )}
          </div>

          <input
            ref={avatarInputRef}
            type="file"
            accept=".jpg,.jpeg,.png"
            className="hidden"
            onChange={handleAvatarChange}
          />

          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            disabled={uploadingAvatar || saving}
            className="btn-ghost text-[11px] lg:text-xs text-primary-600 px-2 py-1 mt-0.5 lg:mb-1 disabled:opacity-60"
          >
            {uploadingAvatar ? <Loader2 className="w-3 h-3 animate-spin" /> : <Camera className="w-3 h-3" />}
            {uploadingAvatar ? "Unggah..." : "Ubah foto"}
          </button>
        </div>

        <div className="min-w-0 flex-1 lg:w-full lg:text-center">
          <h2 className="font-display font-bold text-base lg:text-lg text-slate-800 truncate">{name || "-"}</h2>
          <p className="text-xs lg:text-sm text-slate-500 truncate">{email}</p>
          <div className="inline-flex items-center gap-1.5 mt-1.5 bg-primary-50 text-primary-700 px-2.5 py-0.5 rounded-full">
            <Shield className="w-3 h-3" />
            <span className="text-[11px] font-semibold">Admin (Kepala Sekolah)</span>
          </div>

          <div className="mt-3 hidden lg:grid w-full grid-cols-1 gap-2 text-left">
            <InfoPill icon={<BriefcaseBusiness className="w-3.5 h-3.5" />} value={jabatan || "Jabatan belum diisi"} />
            <InfoPill icon={<School className="w-3.5 h-3.5" />} value={namaSekolah || "Nama sekolah belum diisi"} />
            <InfoPill icon={<IdCard className="w-3.5 h-3.5" />} value={nip || "NIP belum diisi"} />
          </div>
        </div>
      </div>

      <div className="card p-3.5 sm:p-5 space-y-2.5 sm:space-y-3">
        <p className="section-title mb-1">Edit Profil</p>

        <div className="grid gap-2.5 sm:gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Nama Lengkap</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  className="input pl-9"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama lengkap Anda"
                />
              </div>
            </div>

            <div>
              <label className="label">Jabatan</label>
              <div className="relative">
                <BriefcaseBusiness className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  className="input pl-9"
                  value={jabatan}
                  onChange={(e) => setJabatan(e.target.value)}
                  placeholder="Contoh: Kepala Sekolah"
                />
              </div>
            </div>

            <div>
              <label className="label">NIP</label>
              <div className="relative">
                <IdCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  className="input pl-9"
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  placeholder="Masukkan NIP"
                />
              </div>
            </div>

            <div>
              <label className="label">Nama Sekolah</label>
              <div className="relative">
                <School className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  className="input pl-9"
                  value={namaSekolah}
                  onChange={(e) => setNamaSekolah(e.target.value)}
                  placeholder="Nama sekolah"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="label">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="email" className="input pl-9 opacity-60" value={email} disabled />
            </div>
          </div>

          {saveError && (
            <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{saveError}</p>
          )}

          <button onClick={handleSave} disabled={saving || !name.trim()} className="btn-primary w-full">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saved ? "Tersimpan" : "Simpan perubahan"}
          </button>

          <div className="pt-3 border-t border-surface-100 space-y-2.5">
            <div className="flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-primary-600" />
              <p className="text-xs font-semibold text-slate-700">
                Tanda Tangan Barcode Digital
              </p>
            </div>
            <p className="text-xs text-slate-500">
              Unggah gambar tanda tangan barcode/QR digital (PNG/JPG). Gambar ini akan otomatis ditampilkan di bagian tanda tangan saat cetak atau simpan PDF.
            </p>

            <input
              ref={signatureInputRef}
              type="file"
              accept=".png,.jpg,.jpeg"
              className="hidden"
              onChange={handleSignatureChange}
            />

            {signatureVisible && (
              <div className="inline-flex items-center gap-3 rounded-xl border border-surface-200 bg-white p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={signaturePreviewUrl ?? `${signatureBaseUrl}?v=${signatureVersion}`}
                  alt="Tanda tangan barcode digital"
                  className="h-20 max-w-[220px] object-contain"
                  onError={() => {
                    if (!signaturePreviewUrl) setSignatureVisible(false);
                  }}
                />
                <button
                  type="button"
                  onClick={handleDeleteSignature}
                  disabled={deletingSignature || uploadingSignature}
                  className="btn-ghost text-red-500 p-2"
                  title="Hapus tanda tangan"
                >
                  {deletingSignature ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </button>
              </div>
            )}

            {signatureError && (
              <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                {signatureError}
              </p>
            )}

            <button
              type="button"
              onClick={() => signatureInputRef.current?.click()}
              disabled={uploadingSignature || deletingSignature}
              className="btn-secondary w-full text-xs py-2"
            >
              {uploadingSignature ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-primary-600" />
              )}
              {uploadingSignature
                ? "Mengunggah tanda tangan..."
                : signatureVisible
                ? "Ganti Tanda Tangan Barcode"
                : "Upload Tanda Tangan Barcode"}
            </button>
          </div>

          <div className="pt-3 border-t border-surface-100 space-y-2.5">
            <div className="flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4 text-primary-600" />
              <p className="text-xs font-semibold text-slate-700">
                Logo & Favicon Aplikasi
              </p>
            </div>
            <p className="text-xs text-slate-500">
              Unggah gambar logo (PNG/JPG/WEBP, disarankan persegi 1:1). Gambar ini akan dipakai sebagai logo sidebar dan favicon tab browser aplikasi.
            </p>

            <input
              ref={logoInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={handleLogoChange}
            />

            <div className="inline-flex items-center gap-3 rounded-xl border border-surface-200 bg-white p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  logoVisible
                    ? logoPreviewUrl ?? `${logoBaseUrl}?v=${logoVersion}`
                    : DEFAULT_LOGO_PATH
                }
                alt="Logo & favicon aplikasi"
                className="h-14 w-14 rounded-lg object-contain bg-surface-50 p-1"
                onLoad={() => {
                  if (logoVisible && !logoPreviewUrl) {
                    setStoredLogoUrl(`${logoBaseUrl}?v=${logoVersion}`);
                  }
                }}
                onError={() => {
                  if (!logoPreviewUrl && logoVisible) {
                    setLogoVisible(false);
                    setStoredLogoUrl(null);
                  }
                }}
              />
              <div className="text-xs text-slate-500">
                <p className="font-semibold text-slate-700">
                  {logoVisible ? "Logo kustom aktif" : "Logo default aplikasi"}
                </p>
                <p>Otomatis diterapkan ke logo & favicon</p>
              </div>
              {logoVisible && (
                <button
                  type="button"
                  onClick={handleDeleteLogo}
                  disabled={deletingLogo || uploadingLogo}
                  className="btn-ghost text-red-500 p-2"
                  title="Hapus logo kustom (kembali ke default)"
                >
                  {deletingLogo ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>

            {logoError && (
              <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                {logoError}
              </p>
            )}

            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              disabled={uploadingLogo || deletingLogo}
              className="btn-secondary w-full text-xs py-2"
            >
              {uploadingLogo ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-primary-600" />
              )}
              {uploadingLogo
                ? "Mengunggah logo..."
                : logoVisible
                ? "Ganti Logo & Favicon"
                : "Upload Logo & Favicon"}
            </button>
          </div>

          <div className="pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => {
                setShowPasswordForm((prev) => !prev);
                setPasswordMsg(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:underline"
            >
              <KeyRound className="w-3.5 h-3.5" />
              {showPasswordForm ? "Tutup Ubah Password" : "Ubah Password"}
            </button>

            {showPasswordForm && (
              <form onSubmit={handleUpdatePassword} className="mt-2.5 space-y-2.5">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="label">Password Baru</label>
                    <input
                      type="password"
                      className="input"
                      placeholder="Minimal 6 karakter"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                  </div>
                  <div>
                    <label className="label">Konfirmasi Password</label>
                    <input
                      type="password"
                      className="input"
                      placeholder="Ulangi password baru"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                  </div>
                </div>
                {passwordMsg && (
                  <p
                    className={`text-xs rounded-xl px-3 py-2 border ${
                      passwordMsg.type === "ok"
                        ? "text-primary-700 bg-primary-50 border-primary-100"
                        : "text-red-600 bg-red-50 border-red-100"
                    }`}
                  >
                    {passwordMsg.text}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={updatingPassword}
                  className="btn-secondary w-full text-xs py-2"
                >
                  {updatingPassword ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  {updatingPassword ? "Memperbarui..." : "Simpan Password Baru"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
  );
}

function InfoPill({ icon, value }: { icon: React.ReactNode; value: string }) {
  return (
    <div className="flex items-center gap-1.5 rounded-xl border border-surface-200 bg-surface-50 px-3 py-2 text-xs text-slate-600">
      <span className="text-slate-500">{icon}</span>
      <span className="truncate">{value}</span>
    </div>
  );
}