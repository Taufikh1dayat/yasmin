'use client';

import React, { useState } from 'react';
import {
  Send,
  Search,
  CheckCircle2,
  Copy,
  PhoneCall,
  Lock,
  Upload,
  Trash2,
  UserCheck,
  ShieldAlert,
  Loader2,
} from 'lucide-react';

interface BranchOption {
  id: string;
  name: string;
  city: string;
}

type DocSlotKey = 'ktp' | 'kk' | 'passport' | 'contract' | 'arc';

interface UploadedDocInfo {
  url: string;
  fileName: string;
  previewUrl?: string;
}

const DESTINATION_COUNTRIES = [
  'Malaysia',
  'Taiwan',
  'Hong Kong',
  'Singapura',
  'Arab Saudi',
  'Uni Emirat Arab',
  'Qatar',
  'Kuwait',
  'Oman',
  'Brunei Darussalam',
  'Korea Selatan',
  'Jepang',
  'Yordania',
  'Kapal / Sektor Perikanan Internasional',
  'Lainnya',
];

const REPORTER_RELATIONS = [
  'Korban Sendiri',
  'Suami / Istri',
  'Orang Tua',
  'Anak',
  'Saudara Kandung',
  'Keluarga / Kerabat',
  'Rekan Kerja',
  'Pendamping / Komunitas',
  'Lainnya',
];

const PROBLEM_OPTIONS = [
  'Gaji Tidak Dibayar / Ditahan',
  'Kekerasan Fisik / Psikis Majikan',
  'Penipuan Penempatan / TPPO (Perdagangan Orang)',
  'Pemotongan Upah Berlebih (Overcharging)',
  'Dokumen / Paspor Ditahan Agen atau Majikan',
  'Jam Kerja Berlebih / Tanpa Hari Libur',
  'Eksploitasi / Pelecehan Seksual',
  'Kecelakaan Kerja & Klaim Asuransi',
  'Sakit / Membutuhkan Pemulangan Darurat',
  'Lainnya',
];

const MAX_DOC_SIZE = 4 * 1024 * 1024; // 4 MB
const ALLOWED_DOC_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

function parseProblemsList(problemsJson?: string | null, fallbackCategory?: string): string[] {
  if (problemsJson) {
    try {
      const parsed = JSON.parse(problemsJson);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter((item): item is string => typeof item === 'string');
      }
    } catch {
      // Abaikan jika format JSON lama
    }
  }
  return fallbackCategory ? [fallbackCategory] : [];
}

function DocumentUploadBox({
  label,
  hint,
  docKey,
  uploaded,
  isUploading,
  onUpload,
  onRemove,
}: {
  label: string;
  hint?: string;
  docKey: DocSlotKey;
  uploaded?: UploadedDocInfo | null;
  isUploading: boolean;
  onUpload: (docKey: DocSlotKey, file: File) => void;
  onRemove: (docKey: DocSlotKey) => void;
}) {
  return (
    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-800">{label}</span>
        {uploaded && (
          <button
            type="button"
            onClick={() => onRemove(docKey)}
            className="text-[11px] font-bold text-red-600 hover:text-red-700 inline-flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" />
            <span>Hapus</span>
          </button>
        )}
      </div>

      {hint && <p className="text-[11px] text-slate-500">{hint}</p>}

      {uploaded ? (
        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span className="font-semibold text-emerald-900 truncate">{uploaded.fileName}</span>
          </div>
          {uploaded.previewUrl && (
            <a
              href={uploaded.previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-bold text-emerald-700 hover:underline flex-shrink-0"
            >
              Pratinjau
            </a>
          )}
        </div>
      ) : (
        <label className="cursor-pointer w-full py-2.5 px-3 rounded-lg bg-white hover:bg-slate-100 border border-dashed border-slate-300 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors">
          {isUploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
              <span className="text-emerald-700">Mengunggah berkas...</span>
            </>
          ) : (
            <>
              <Upload className="w-4 h-4 text-emerald-700" />
              <span>Pilih Foto / PDF (Maks 4 MB)</span>
            </>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
            disabled={isUploading}
            onChange={(e) => {
              const inputEl = e.target;
              const file = inputEl.files?.[0];
              if (file) {
                onUpload(docKey, file);
              }
              inputEl.value = '';
            }}
            className="hidden"
          />
        </label>
      )}
    </div>
  );
}

const INITIAL_FORM_STATE = {
  // Identitas Pelapor
  complainantName: '',
  reporterNik: '',
  reporterAddress: '',
  contact: '',
  reporterRelation: 'Korban Sendiri',
  // Identitas Korban
  victimName: '',
  victimPassportNo: '',
  victimContact: '',
  countryOption: 'Malaysia',
  customCountry: '',
  employerName: '',
  employerContact: '',
  workAddress: '',
  otherProblemDetail: '',
  branchId: '',
  chronology: '',
  website_hp: '',
};

export default function ComplaintSection({ branches = [] }: { branches?: BranchOption[] }) {
  const [activeTab, setActiveTab] = useState<'form' | 'track'>('form');

  // State Form Baru
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [selectedProblems, setSelectedProblems] = useState<string[]>(['Gaji Tidak Dibayar / Ditahan']);
  const [uploadedDocs, setUploadedDocs] = useState<Partial<Record<DocSlotKey, UploadedDocInfo>>>({});
  const [uploadingDocs, setUploadingDocs] = useState<Partial<Record<DocSlotKey, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // State Pelacakan Tiket
  const [ticketInput, setTicketInput] = useState('');
  const [isTracking, setIsTracking] = useState(false);
  const [trackingResult, setTrackingResult] = useState<any>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);

  const toggleProblem = (problem: string) => {
    setSelectedProblems((prev) =>
      prev.includes(problem) ? prev.filter((item) => item !== problem) : [...prev, problem]
    );
  };

  const handleDocUpload = async (docKey: DocSlotKey, file: File) => {
    if (!ALLOWED_DOC_TYPES.has(file.type)) {
      alert('Format berkas tidak didukung. Gunakan foto (JPG, PNG, WEBP, GIF) atau PDF.');
      return;
    }

    if (file.size > MAX_DOC_SIZE) {
      alert('Ukuran berkas melebihi batas maksimal 4 MB.');
      return;
    }

    setUploadingDocs((prev) => ({ ...prev, [docKey]: true }));
    const data = new FormData();
    data.append('file', file);
    data.append('docType', docKey);

    try {
      const res = await fetch('/api/complaints/upload', {
        method: 'POST',
        body: data,
      });
      const result = await res.json();
      if (res.ok && result.url) {
        const previewUrl = URL.createObjectURL(file);
        setUploadedDocs((prev) => {
          const oldPreview = prev[docKey]?.previewUrl;
          if (oldPreview) URL.revokeObjectURL(oldPreview);
          return {
            ...prev,
            [docKey]: { url: result.url, fileName: file.name, previewUrl },
          };
        });
      } else {
        alert(result.error || 'Gagal mengunggah berkas dokumen.');
      }
    } catch {
      alert('Koneksi saat mengunggah dokumen gagal. Silakan coba lagi.');
    } finally {
      setUploadingDocs((prev) => ({ ...prev, [docKey]: false }));
    }
  };

  const handleRemoveDoc = (docKey: DocSlotKey) => {
    setUploadedDocs((prev) => {
      const oldPreview = prev[docKey]?.previewUrl;
      if (oldPreview) URL.revokeObjectURL(oldPreview);
      const next = { ...prev };
      delete next[docKey];
      return next;
    });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (Object.values(uploadingDocs).some(Boolean)) {
      alert('Mohon tunggu hingga seluruh unggahan berkas selesai.');
      return;
    }

    if (selectedProblems.length === 0) {
      alert('Mohon centang minimal satu permasalahan yang dihadapi korban.');
      return;
    }

    const finalCountry =
      formData.countryOption === 'Lainnya'
        ? formData.customCountry.trim()
        : formData.countryOption;

    if (!finalCountry) {
      alert('Mohon tuliskan negara penempatan korban.');
      return;
    }

    const normalizedProblems = selectedProblems.map((prob) =>
      prob === 'Lainnya' && formData.otherProblemDetail.trim()
        ? `Lainnya: ${formData.otherProblemDetail.trim()}`
        : prob
    );

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complainantName: isAnonymous ? 'Anonim' : formData.complainantName,
          isAnonymous,
          reporterNik: formData.reporterNik,
          reporterAddress: formData.reporterAddress,
          contact: formData.contact,
          reporterRelation: formData.reporterRelation,
          ktpUrl: uploadedDocs.ktp?.url || null,
          kkUrl: uploadedDocs.kk?.url || null,
          victimName: formData.victimName,
          victimPassportNo: formData.victimPassportNo,
          victimContact: formData.victimContact,
          workerLocation: finalCountry,
          employerName: formData.employerName,
          employerContact: formData.employerContact,
          workAddress: formData.workAddress,
          problems: normalizedProblems,
          category: normalizedProblems.join(', '),
          chronology: formData.chronology,
          branchId: formData.branchId || null,
          passportUrl: uploadedDocs.passport?.url || null,
          contractUrl: uploadedDocs.contract?.url || null,
          arcIdUrl: uploadedDocs.arc?.url || null,
          website_hp: formData.website_hp,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        Object.values(uploadedDocs).forEach((doc) => {
          if (doc?.previewUrl) URL.revokeObjectURL(doc.previewUrl);
        });
        setSubmitSuccess(data.ticketCode);
        setFormData(INITIAL_FORM_STATE);
        setSelectedProblems(['Gaji Tidak Dibayar / Ditahan']);
        setUploadedDocs({});
        setIsAnonymous(false);
      } else {
        alert(data.error || 'Terjadi kesalahan saat mengirim laporan.');
      }
    } catch {
      alert('Gagal mengirimkan pengaduan. Pastikan koneksi server aktif.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTrackTicket = async (codeToSearch?: string) => {
    const code = (codeToSearch || ticketInput).trim();
    if (!code) return;
    setIsTracking(true);
    setTrackingError(null);
    setTrackingResult(null);

    try {
      const res = await fetch(`/api/complaints?ticket=${encodeURIComponent(code)}`);
      const data = await res.json();
      if (res.ok) {
        setTrackingResult(data);
      } else {
        setTrackingError(data.error || 'Tiket tidak ditemukan');
      }
    } catch {
      setTrackingError('Gagal menghubungkan ke server pelacakan.');
    } finally {
      setIsTracking(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert(`Kode tiket ${text} berhasil disalin ke clipboard!`);
  };

  const isAnyDocUploading = Object.values(uploadingDocs).some(Boolean);

  return (
    <section id="pengaduan" className="py-20 bg-slate-50 relative">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200">
            <Lock className="w-3.5 h-3.5 text-emerald-700" />
            <span>Kerahasiaan Terjamin & Bebas Biaya</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Layanan Pengaduan Kasus Buruh Migran
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            Sampaikan laporan pengaduan lengkap identitas pelapor, identitas korban, serta dokumen pendukung, atau lacak perkembangan kasus menggunakan kode tiket.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-2xl bg-white p-1.5 shadow-sm border border-slate-200 max-w-md mx-auto mb-8">
          <button
            type="button"
            onClick={() => {
              setActiveTab('form');
              setSubmitSuccess(null);
            }}
            className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'form'
                ? 'bg-brand-green-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Formulir Aduan Baru</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('track')}
            className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'track'
                ? 'bg-brand-blue-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>Lacak Status Tiket</span>
          </button>
        </div>

        {/* TAB 1: FORM PENGADUAN BARU */}
        {activeTab === 'form' && (
          <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-slate-200/80">
            {submitSuccess ? (
              <div className="text-center py-8 space-y-5">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-extrabold text-slate-900">
                  Laporan Pengaduan Berhasil Dikirim!
                </h3>
                <p className="text-sm text-slate-600 max-w-lg mx-auto">
                  Terima kasih atas laporan Anda. Tim advokasi YASMIN akan segera menelaah kronologi kasus dan menghubungi Anda melalui kontak yang diberikan.
                </p>

                <div className="p-4 bg-slate-50 border-2 border-dashed border-emerald-500 rounded-2xl max-w-sm mx-auto space-y-2">
                  <span className="text-xs text-slate-500 font-medium block">
                    KODE TIKET PELACAKAN ANDA:
                  </span>
                  <div className="flex items-center justify-center gap-3">
                    <span className="text-2xl font-black tracking-wider text-emerald-700 font-mono">
                      {submitSuccess}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(submitSuccess)}
                      className="p-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 transition-colors"
                      title="Salin Kode Tiket"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    *Simpan kode tiket ini untuk mengecek status tindak lanjut aduan Anda kapan saja.
                  </p>
                </div>

                <div className="pt-4 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setTicketInput(submitSuccess);
                      setActiveTab('track');
                      handleTrackTicket(submitSuccess);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-brand-blue-900 hover:bg-brand-blue-950 text-white font-bold text-xs"
                  >
                    Lihat Status Tiket Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmitSuccess(null)}
                    className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                  >
                    Kirim Aduan Lain
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-8">
                {/* Honeypot anti-spam */}
                <input
                  type="text"
                  name="website_hp"
                  value={formData.website_hp}
                  onChange={(e) => setFormData({ ...formData, website_hp: e.target.value })}
                  tabIndex={-1}
                  autoComplete="off"
                  className="hidden"
                />

                {/* Anonymous Protection Switcher */}
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="anonymousCheck"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <label htmlFor="anonymousCheck" className="text-sm font-bold text-slate-800 cursor-pointer">
                      Rahasiakan Identitas Pelapor (Lapor Sebagai Anonim)
                    </label>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Centang opsi ini jika Anda merasa terancam atau ingin nama pelapor disamarkan di sistem.
                    </p>
                  </div>
                </div>

                {/* BAGIAN 1: IDENTITAS PELAPOR */}
                <div className="space-y-5 p-5 sm:p-6 rounded-2xl bg-slate-50/70 border border-slate-200/90">
                  <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3">
                    <div className="p-2 rounded-lg bg-emerald-100 text-emerald-800">
                      <UserCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">1. Identitas Pelapor</h3>
                      <p className="text-xs text-slate-500">Data pihak yang menyampaikan pengaduan kasus.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Nama Lengkap Pelapor {!isAnonymous && <span className="text-red-500">*</span>}
                      </label>
                      <input
                        type="text"
                        disabled={isAnonymous}
                        required={!isAnonymous}
                        placeholder={isAnonymous ? 'Disamarkan (Anonim)' : 'Contoh: Siti Rahmawati'}
                        value={formData.complainantName}
                        onChange={(e) => setFormData({ ...formData, complainantName: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white disabled:bg-slate-100 disabled:text-slate-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        NIK Pelapor (16 Digit)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={20}
                        placeholder="Contoh: 3301124508900001"
                        value={formData.reporterNik}
                        onChange={(e) => setFormData({ ...formData, reporterNik: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        No. Kontak / WhatsApp Pelapor <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="Contoh: 081234567890"
                        value={formData.contact}
                        onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Hubungannya dengan Korban <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={formData.reporterRelation}
                        onChange={(e) => setFormData({ ...formData, reporterRelation: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                      >
                        {REPORTER_RELATIONS.map((rel) => (
                          <option key={rel} value={rel}>{rel}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Alamat Lengkap Pelapor <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={2}
                      placeholder="Jalan, Dusun/RT/RW, Desa/Kelurahan, Kecamatan, Kabupaten/Kota, Provinsi"
                      value={formData.reporterAddress}
                      onChange={(e) => setFormData({ ...formData, reporterAddress: e.target.value })}
                      className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    />
                  </div>

                  {/* Dokumen Pendukung Pelapor */}
                  <div className="space-y-2.5 pt-2">
                    <span className="block text-xs font-bold text-slate-700">
                      Dokumen Pendukung Pelapor (Opsional — unggah jika tersedia)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <DocumentUploadBox
                        label="Foto KTP Pelapor"
                        hint="Format JPG, PNG, WEBP, atau PDF (Maks 4 MB)"
                        docKey="ktp"
                        uploaded={uploadedDocs.ktp}
                        isUploading={Boolean(uploadingDocs.ktp)}
                        onUpload={handleDocUpload}
                        onRemove={handleRemoveDoc}
                      />
                      <DocumentUploadBox
                        label="Foto Kartu Keluarga (KK)"
                        hint="Format JPG, PNG, WEBP, atau PDF (Maks 4 MB)"
                        docKey="kk"
                        uploaded={uploadedDocs.kk}
                        isUploading={Boolean(uploadingDocs.kk)}
                        onUpload={handleDocUpload}
                        onRemove={handleRemoveDoc}
                      />
                    </div>
                  </div>
                </div>

                {/* BAGIAN 2: IDENTITAS KORBAN & DETAIL KASUS */}
                <div className="space-y-5 p-5 sm:p-6 rounded-2xl bg-slate-50/70 border border-slate-200/90">
                  <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3">
                    <div className="p-2 rounded-lg bg-blue-100 text-brand-blue-900">
                      <ShieldAlert className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">2. Identitas Korban & Permasalahan</h3>
                      <p className="text-xs text-slate-500">Data pekerja migran yang mengalami permasalahan serta rincian tempat kerja.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Nama Lengkap Korban <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Nama lengkap pekerja migran sesuai paspor/KTP"
                        value={formData.victimName}
                        onChange={(e) => setFormData({ ...formData, victimName: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        No. Paspor Korban
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: C1234567 (isi jika diketahui)"
                        value={formData.victimPassportNo}
                        onChange={(e) => setFormData({ ...formData, victimPassportNo: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-mono uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        No. Kontak Korban (Jika Masih Bisa Dihubungi)
                      </label>
                      <input
                        type="tel"
                        placeholder="Nomor telepon / WhatsApp korban di luar negeri"
                        value={formData.victimContact}
                        onChange={(e) => setFormData({ ...formData, victimContact: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Negara Penempatan <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={formData.countryOption}
                        onChange={(e) => setFormData({ ...formData, countryOption: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                      >
                        {DESTINATION_COUNTRIES.map((country) => (
                          <option key={country} value={country}>{country}</option>
                        ))}
                      </select>
                      {formData.countryOption === 'Lainnya' && (
                        <input
                          type="text"
                          required
                          placeholder="Tuliskan nama negara penempatan"
                          value={formData.customCountry}
                          onChange={(e) => setFormData({ ...formData, customCountry: e.target.value })}
                          className="mt-2 w-full px-4 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Nama Majikan / Pengguna / Agensi
                      </label>
                      <input
                        type="text"
                        placeholder="Nama majikan atau perusahaan tempat bekerja"
                        value={formData.employerName}
                        onChange={(e) => setFormData({ ...formData, employerName: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        No. Kontak Majikan / Agen
                      </label>
                      <input
                        type="tel"
                        placeholder="Nomor telepon majikan atau agensi (jika ada)"
                        value={formData.employerContact}
                        onChange={(e) => setFormData({ ...formData, employerContact: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Alamat Tempat Kerja Korban
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Alamat rumah majikan, pabrik, perkebunan, atau kapal tempat korban bekerja"
                      value={formData.workAddress}
                      onChange={(e) => setFormData({ ...formData, workAddress: e.target.value })}
                      className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    />
                  </div>

                  {/* Permasalahan yang Dihadapi (Kolom Centang Multi-Pilihan) */}
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-800">
                        Permasalahan yang Dihadapi <span className="text-red-500">*</span>
                      </label>
                      <span className="text-[11px] text-slate-500">
                        Boleh mencentang lebih dari satu pilihan apabila korban menghadapi permasalahan ganda.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {PROBLEM_OPTIONS.map((problem) => {
                        const checked = selectedProblems.includes(problem);
                        return (
                          <label
                            key={problem}
                            className={`p-3 rounded-xl border text-xs font-semibold flex items-start gap-2.5 cursor-pointer transition-all ${
                              checked
                                ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-xs'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/70'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleProblem(problem)}
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                            />
                            <span className="leading-snug">{problem}</span>
                          </label>
                        );
                      })}
                    </div>

                    {selectedProblems.includes('Lainnya') && (
                      <input
                        type="text"
                        placeholder="Tuliskan permasalahan lainnya secara singkat..."
                        value={formData.otherProblemDetail}
                        onChange={(e) => setFormData({ ...formData, otherProblemDetail: e.target.value })}
                        className="w-full px-4 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                      />
                    )}
                  </div>

                  {/* Kronologi Masalah */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Kronologi Kejadian / Deskripsi Masalah <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Ceritakan secara singkat kronologi peristiwa: sejak kapan berangkat/bekerja, nama P3MI/agen perekrut jika tahu, kejadian yang dialami, dan bantuan apa yang dibutuhkan..."
                      value={formData.chronology}
                      onChange={(e) => setFormData({ ...formData, chronology: e.target.value })}
                      className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    />
                  </div>

                  {/* Posko Tujuan */}
                  {branches.length > 0 && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Pilih Posko Tujuan / Terdekat (Opsional)
                      </label>
                      <select
                        value={formData.branchId}
                        onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                      >
                        <option value="">-- Diteruskan ke Sekretariat Pusat --</option>
                        {branches.map((b) => (
                          <option key={b.id} value={b.id}>{b.name} ({b.city})</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Dokumen Pendukung Korban */}
                  <div className="space-y-2.5 pt-2">
                    <span className="block text-xs font-bold text-slate-700">
                      Dokumen Pendukung Korban (Opsional — unggah jika tersedia)
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <DocumentUploadBox
                        label="Foto Paspor"
                        hint="JPG, PNG, WEBP, PDF (Maks 4 MB)"
                        docKey="passport"
                        uploaded={uploadedDocs.passport}
                        isUploading={Boolean(uploadingDocs.passport)}
                        onUpload={handleDocUpload}
                        onRemove={handleRemoveDoc}
                      />
                      <DocumentUploadBox
                        label="Foto Kontrak Kerja"
                        hint="JPG, PNG, WEBP, PDF (Maks 4 MB)"
                        docKey="contract"
                        uploaded={uploadedDocs.contract}
                        isUploading={Boolean(uploadingDocs.contract)}
                        onUpload={handleDocUpload}
                        onRemove={handleRemoveDoc}
                      />
                      <DocumentUploadBox
                        label="Foto ID Card / ARC"
                        hint="JPG, PNG, WEBP, PDF (Maks 4 MB)"
                        docKey="arc"
                        uploaded={uploadedDocs.arc}
                        isUploading={Boolean(uploadingDocs.arc)}
                        onUpload={handleDocUpload}
                        onRemove={handleRemoveDoc}
                      />
                    </div>
                  </div>
                </div>

                {/* Submit Action Button */}
                <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-100">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0" />
                    <span>Laporan dan dokumen Anda dijaga kerahasiaannya oleh tim advokasi YASMIN.</span>
                  </span>
                  <button
                    type="submit"
                    disabled={isSubmitting || isAnyDocUploading}
                    className="w-full sm:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <span>Mengirim Laporan...</span>
                    ) : isAnyDocUploading ? (
                      <span>Menunggu Unggahan Berkas...</span>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Kirim Laporan Pengaduan</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* TAB 2: LACAK STATUS TIKET PENGADUAN */}
        {activeTab === 'track' && (
          <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-slate-200/80 space-y-8">
            <div className="max-w-xl mx-auto text-center space-y-4">
              <h3 className="text-xl font-bold text-slate-900">
                Lacak Status Kasus Pengaduan
              </h3>
              <p className="text-xs text-slate-600">
                Masukkan kode tiket pengaduan yang Anda peroleh saat mendaftar untuk melihat perkembangan pendampingan kasus.
              </p>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Contoh: YSM-2026-A109"
                  value={ticketInput}
                  onChange={(e) => setTicketInput(e.target.value.toUpperCase())}
                  className="flex-1 px-4 py-2.5 text-sm font-mono font-bold tracking-wide uppercase rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue-800 bg-slate-50 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => handleTrackTicket()}
                  disabled={isTracking || !ticketInput}
                  className="px-6 py-2.5 rounded-xl bg-brand-blue-900 hover:bg-brand-blue-950 text-white font-bold text-xs disabled:opacity-50 transition-all flex items-center gap-2"
                >
                  {isTracking ? 'Melacak...' : 'Lacak Kasus'}
                </button>
              </div>

              {/* Demo Quick Chips */}
              <div className="flex items-center justify-center gap-2 text-xs text-slate-500 pt-2">
                <span>Coba kode contoh:</span>
                <button
                  type="button"
                  onClick={() => {
                    setTicketInput('YSM-2026-A109');
                    handleTrackTicket('YSM-2026-A109');
                  }}
                  className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 hover:bg-emerald-100"
                >
                  YSM-2026-A109
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTicketInput('YSM-2026-B220');
                    handleTrackTicket('YSM-2026-B220');
                  }}
                  className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 hover:bg-blue-100"
                >
                  YSM-2026-B220
                </button>
              </div>
            </div>

            {/* Tracking Error */}
            {trackingError && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-center max-w-xl mx-auto text-xs text-red-700">
                {trackingError}
              </div>
            )}

            {/* Tracking Result Card */}
            {trackingResult && (
              <div className="border border-slate-200 rounded-2xl p-6 sm:p-8 bg-slate-50 space-y-6 max-w-2xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-3">
                  <div>
                    <span className="text-xs text-slate-500 font-medium">Nomor Tiket:</span>
                    <span className="text-xl font-black font-mono text-brand-blue-950 block">
                      {trackingResult.ticketCode}
                    </span>
                  </div>
                  <div>
                    <span
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                        trackingResult.status === 'SELESAI'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : trackingResult.status === 'MEDIASI_HUKUM'
                          ? 'bg-amber-100 text-amber-800 border-amber-300'
                          : trackingResult.status === 'SEDANG_DITANGANI'
                          ? 'bg-blue-100 text-blue-800 border-blue-300'
                          : 'bg-slate-200 text-slate-800 border-slate-300'
                      }`}
                    >
                      Status: {trackingResult.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                {/* Info Rincian (Data sensitif disamarkan demi privasi) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 block font-medium">Pelapor (Terlindungi):</span>
                    <span className="font-bold text-slate-800">{trackingResult.complainantName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block font-medium">Negara Penempatan:</span>
                    <span className="font-bold text-slate-800">{trackingResult.workerLocation}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500 block font-medium mb-1">Permasalahan yang Dilaporkan:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {parseProblemsList(trackingResult.problems, trackingResult.category).map((prob) => (
                        <span
                          key={prob}
                          className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-800 font-bold text-[11px]"
                        >
                          {prob}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500 block font-medium">Posko Penanggung Jawab:</span>
                    <span className="font-bold text-slate-800">
                      {trackingResult.branch ? trackingResult.branch.name : 'Sekretariat Nasional Pusat'}
                    </span>
                  </div>
                </div>

                {/* Catatan Advokasi */}
                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
                  <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Catatan Resmi Tim Pendamping YASMIN:
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {trackingResult.adminNotes || 'Belum ada catatan baru dari tim pendamping.'}
                  </p>
                </div>

                {/* WhatsApp Helpdesk Action */}
                {trackingResult.branch && trackingResult.branch.hotline && (
                  <div className="pt-2 text-center">
                    <a
                      href={`https://wa.me/62${trackingResult.branch.hotline.replace(/^0/, '').replace(/[^0-9]/g, '')}?text=Halo%20YASMIN%2C%20saya%20ingin%20menanyakan%20perkembangan%20tiket%20${trackingResult.ticketCode}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-4 py-2 rounded-xl transition-colors"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>Hubungi Hotline Penangan Kasus ({trackingResult.branch.hotline})</span>
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
