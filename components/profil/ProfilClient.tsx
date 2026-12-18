"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  User,
  Mail,
  LogOut,
  Save,
  Loader2,
  BookOpen,
  Shield,
  BriefcaseBusiness,
  IdCard,
  School,
  Camera,
} from "lucide-react";
import type { UserRole } from "@/types";
import CinematicAgendaIntro from "@/components/auth/CinematicAgendaIntro";
import { compressImageFile } from "@/lib/upload-compression";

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

  const [name, setName] = useState(profile?.name ?? "");
  const [jabatan, setJabatan] = useState(profile?.jabatan ?? "");
  const [nip, setNip] = useState(profile?.nip ?? "");
  const [namaSekolah, setNamaSekolah] = useState(profile?.nama_sekolah ?? "");
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [isClosingApp, setIsClosingApp] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [avatarVersion, setAvatarVersion] = useState(Date.now());
  const [avatarVisible, setAvatarVisible] = useState(true);

  const avatarBaseUrl = supabase.storage
    .from("undangan")
    .getPublicUrl(`${userId}/profile-avatar`).data.publicUrl;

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
        maxWidth: 1200,
        maxHeight: 1200,
        quality: 0.82,
        minBytes: 120 * 1024,
        outputType: "image/jpeg",
        forceOutputType: true,
      });

      const { error } = await supabase.storage.from("undangan").upload(
        `${userId}/profile-avatar`,
        optimized.file,
        {
          cacheControl: "3600",
          upsert: true,
          contentType: optimized.file.type || "image/jpeg",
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

  function handleLogoutRequest() {
    if (loggingOut || isClosingApp) return;
    if (!confirm("Yakin ingin keluar?")) return;
    setIsClosingApp(true);
  }

  const handleCloseAnimationComplete = useCallback(async () => {
    setLoggingOut(true);

    try {
      await supabase.auth.signOut();
      window.sessionStorage.setItem("agendaku_skip_intro", "1");
      router.push("/auth/login");
      router.refresh();
    } catch {
      router.push("/auth/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
      setIsClosingApp(false);
    }
  }, [router, supabase]);

  return (
    <>
      {isClosingApp && (
        <CinematicAgendaIntro mode="close" onComplete={handleCloseAnimationComplete} />
      )}

      <div className="px-4 md:px-6 pt-4 md:pt-5 pb-8 space-y-4">
        <div className="card flex flex-col items-center py-6 animate-slide-up">
          <div className="relative w-20 h-20 rounded-3xl overflow-hidden mb-3 shadow-float bg-gradient-to-br from-primary-400 to-primary-600">
            <span className="absolute inset-0 flex items-center justify-center text-3xl font-display font-bold text-white">
              {(name || email || "A").charAt(0).toUpperCase()}
            </span>
            {avatarVisible && (
              <Image
                src={`${avatarBaseUrl}?v=${avatarVersion}`}
                alt="Foto profil"
                fill
                sizes="80px"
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
            className="btn-ghost text-xs text-primary-600 -mt-1 mb-2 disabled:opacity-60"
          >
            {uploadingAvatar ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
            {uploadingAvatar ? "Mengunggah foto..." : "Upload foto"}
          </button>

          <h2 className="font-display font-bold text-lg text-slate-800 text-center">{name || "-"}</h2>
          <p className="text-sm text-slate-500 mt-0.5 text-center">{email}</p>
          <div className="flex items-center gap-1.5 mt-2 bg-primary-50 text-primary-700 px-3 py-1 rounded-full">
            <Shield className="w-3.5 h-3.5" />
            <span className="text-xs font-semibold">Admin (Kepala Sekolah)</span>
          </div>

          <div className="mt-3 grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
            <InfoPill icon={<BriefcaseBusiness className="w-3.5 h-3.5" />} value={jabatan || "Jabatan belum diisi"} />
            <InfoPill icon={<School className="w-3.5 h-3.5" />} value={namaSekolah || "Nama sekolah belum diisi"} />
            <InfoPill icon={<IdCard className="w-3.5 h-3.5" />} value={nip || "NIP belum diisi"} />
          </div>
        </div>

        <div className="card space-y-3 animate-slide-up animate-stagger-1">
          <p className="section-title">Edit Profil</p>

          <div className="grid gap-3 md:grid-cols-2">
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
        </div>

        <div className="card animate-slide-up animate-stagger-2">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-primary-500 rounded-xl flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-display font-bold text-slate-800 text-sm">AGENDAKU</p>
              <p className="text-xs text-slate-400">Versi 1.0.0</p>
            </div>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Aplikasi Digital Efektif Untuk Data Kegiatanku. Dirancang khusus untuk mendukung produktivitas Kepala Sekolah.
          </p>
        </div>

        <button
          onClick={handleLogoutRequest}
          disabled={loggingOut || isClosingApp}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl border-2 border-red-100 text-red-500 font-semibold text-sm hover:bg-red-50 active:bg-red-100 transition-all animate-slide-up animate-stagger-3 disabled:opacity-60"
        >
          {loggingOut || isClosingApp ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
          {loggingOut || isClosingApp ? "Keluar..." : "Keluar dari akun"}
        </button>
      </div>
    </>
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