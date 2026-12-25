'use client';

import React from 'react';
import Link from 'next/link';
import { PhoneCall, FileText, ArrowRight, ShieldCheck, MapPin, Newspaper } from 'lucide-react';
import { useSiteSettings } from '@/context/SettingsContext';

export default function HeroSection() {
  const { settings } = useSiteSettings();
  return (
    <section className="relative overflow-hidden text-white bg-slate-900">
      {/* Background Image Dokumenter Otentik */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none"
        style={{ backgroundImage: "url('/images/imigran.jpg?v=3')" }}
      ></div>

      {/* Gradient Overlay Transparan: teks tetap terbaca jelas, gambar terlihat terang */}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-900/50 to-slate-900/30 pointer-events-none"></div>
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-slate-950/40 pointer-events-none"></div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="max-w-3xl space-y-6">
          {/* Label Lembaga Resmi */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>Disahkan Kemenkumham RI 2021 • Lembaga Studi, Riset & Advokasi Buruh Migran</span>
          </div>

          {/* Judul Utama yang Kuat & Lugas */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight">
            Pelindungan, Riset Kebijakan & Kedaulatan Buruh Migran
          </h1>

          {/* Penjelasan Ringkas & Humanis */}
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl font-normal">
            Yayasan Studi Migran Indonesia (YASMIN) didirikan oleh sekelompok aktivis dan purna buruh migran untuk mempengaruhi perubahan kebijakan melalui riset dan hasil kajian, pendampingan pengaduan kasus, pemberdayaan komunitas, serta publikasi warta migrasi ketenagakerjaan.
          </p>

          {/* Tombol Aksi Utama */}
          <div className="flex flex-wrap items-stretch sm:items-center gap-3 pt-2">
            <Link
              href="/publikasi"
              className="px-5 py-3.5 rounded-xl font-bold text-white bg-emerald-700 hover:bg-emerald-600 transition-colors flex items-center justify-center gap-2 text-sm shadow-md"
            >
              <FileText className="w-4 h-4" />
              <span>Hasil Kajian & Policy Paper</span>
            </Link>

            <Link
              href="/#berita-terupdate"
              className="px-5 py-3.5 rounded-xl font-bold text-white bg-brand-blue-900/90 hover:bg-brand-blue-800 border border-blue-500/30 transition-colors flex items-center justify-center gap-2 text-sm shadow-md"
            >
              <Newspaper className="w-4 h-4 text-emerald-300" />
              <span>Press Rilis & Warta Berita</span>
            </Link>

            <Link
              href="/pengaduan"
              className="px-5 py-3.5 rounded-xl font-bold text-white bg-slate-800/90 hover:bg-slate-700 border border-slate-700 transition-colors flex items-center justify-center gap-2 text-sm"
            >
              <span>Ajukan Pengaduan</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/#posko-wilayah"
              className="px-5 py-3.5 rounded-xl font-bold text-slate-200 hover:text-white hover:bg-slate-800/60 border border-white/10 transition-colors flex items-center justify-center gap-2 text-sm"
            >
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span>Kontak Posko Daerah</span>
            </Link>
          </div>
        </div>

        {/* 2 Jalur Layanan Cepat */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-16 pt-8 border-t border-white/15">
          <div className="p-5 rounded-2xl bg-slate-950/60 backdrop-blur-md border border-white/10 flex items-start gap-3.5 shadow-lg">
            <div className="p-2.5 rounded-xl bg-blue-900/80 border border-blue-500/40 text-blue-300 flex-shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">Kerahasiaan Korban Terjamin</h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Pelapor dapat menggunakan opsi anonim demi keselamatan pribadi dan perlindungan saksi sesuai UU PDP.
              </p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-950/60 backdrop-blur-md border border-white/10 flex items-start gap-3.5 shadow-lg">
            <div className="p-2.5 rounded-xl bg-teal-900/80 border border-teal-500/40 text-teal-300 flex-shrink-0">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">Hotline Respons Cepat</h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Terhubung langsung ke koordinator advokasi di nomor resmi WhatsApp: <span className="text-emerald-300 font-bold">{settings.hotline}</span>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
