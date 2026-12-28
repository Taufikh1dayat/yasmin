export interface ArticleItem {
  id: string;
  slug?: string;
  title: string;
  category: string;
  publishedAt: string | Date;
  excerpt: string;
  content?: string;
  author: string;
  imageUrl?: string;
  dispatchNo?: string;
  locationTag?: string;
}

export const DEFAULT_ARTICLES: ArticleItem[] = [
  {
    id: 'art-1',
    slug: 'yasmin-desak-pengawasan-kontrak-abk-perikanan',
    title: 'YASMIN Desak Pemerintah Perketat Pengawasan Klausul Kontrak Mandiri Sektor Perikanan',
    category: 'Kabar Kebijakan',
    publishedAt: '2026-09-15',
    excerpt:
      'Tingginya angka sengketa gaji tak dibayar pada ABK migran membutuhkan harmonisasi regulasi izin penempatan dan asuransi jaminan sosial internasional.',
    content: `CILACAP – Yayasan Studi Migran Indonesia (YASMIN) secara resmi melayangkan nota rekomendasi kebijakan kepada kementerian terkait menyusul berulangnya kasus penelantaran anak buah kapal (ABK) asal Indonesia di perairan internasional.

Direktur YASMIN, Retno Dewi, menegaskan bahwa celah hukum pada skema kontrak kerja mandiri (direct hiring) kerap dimanfaatkan oleh agensi perekrut nakal untuk melepaskan tanggung jawab perlindungan hukum saat sengketa upah dan kecelakaan kerja terjadi di laut lepas.

"Kami menemukan puluhan berkas kontrak yang tidak mencantumkan klausul asuransi kecelakaan kerja internasional sesuai standar ILO C-188. Tanpa perlindungan terpadu sejak pra-pemberangkatan, ABK migran kita terus berada pada posisi tawar yang rentan," ujar Retno dalam keterangan pers di Sekretariat Nasional YASMIN, Majenang, Cilacap.

YASMIN mendesak dibentuknya gugus tugas bersama antara Kementerian Ketenagakerjaan dan Kementerian Kelautan dan Perikanan guna memastikan setiap sertifikasi perjanjian kerja laut melewati audit hukum yang ketat sebelum izin berlayar diterbitkan.`,
    author: 'Redaksi Kebijakan YASMIN',
    imageUrl: '/images/imigran.jpg',
    dispatchNo: 'YSM/RLS/2026/09-01',
    locationTag: 'Cilacap, Jawa Tengah',
  },
  {
    id: 'art-2',
    slug: 'pemberdayaan-purna-pmi-literasi-keuangan-desa',
    title: 'Pemberdayaan Purna PMI: Pelatihan Kewirausahaan & Literasi Keuangan Desa Berbasis Komunitas',
    category: 'Kabar Komunitas',
    publishedAt: '2026-09-11',
    excerpt:
      'Mendorong kemandirian ekonomi keluarga buruh migran agar remitansi yang dihasilkan mampu dikelola menjadi unit usaha produktif berkelanjutan.',
    content: `INDRAMAYU – Divisi Pemberdayaan Komunitas YASMIN menyelenggarakan lokakarya literasi keuangan dan perintisan usaha mikro bagi 45 mantan pekerja migran perempuan di wilayah sentra migrasi Jawa Barat.

Manager Program YASMIN, Nadia Nurul, menyampaikan bahwa remitansi luar negeri seringkali habis untuk kebutuhan konsumtif dalam waktu singkat jika tidak diimbangi dengan pendampingan pengelolaan arus kas keluarga dan pelatihan keterampilan berusaha di kampung halaman.

"Tujuan utama program pemberdayaan ini adalah memastikan para purna migran tidak terpaksa kembali bermigrasi non-prosedural karena jeratan utang atau kegagalan usaha di desa. Kami mendampingi pembentukan koperasi simpan pinjam dan kelompok usaha olahan pangan berbasis potensi lokal," jelas Nadia.

Program ini didukung oleh jaringan paralegal desa yang bertugas memantau perkembangan usaha serta menyediakan konsultasi perlindungan hukum bagi aset-aset hasil remitansi keluarga pekerja migran.`,
    author: 'Divisi Pemberdayaan Komunitas YASMIN',
    imageUrl: '/images/merchandise/kopi-majenang.jpg',
    dispatchNo: 'YSM/RLS/2026/09-02',
    locationTag: 'Indramayu, Jawa Barat',
  },
  {
    id: 'art-3',
    slug: 'posko-yasmin-dampingi-pemulangan-8-pmi-malaysia',
    title: 'Posko Bantuan Hukum YASMIN Dampingi Pemulangan & Tuntutan Hak 8 PMI dari Malaysia',
    category: 'Advokasi Kasus',
    publishedAt: '2026-09-06',
    excerpt:
      'Setelah 7 bulan penahanan paspor oleh majikan di Selangor, tim advokasi hukum berhasil memfasilitasi repatriasi dan pelunasan seluruh tunggakan upah.',
    content: `JAKARTA – Tim Advokasi Lembaga Bantuan Hukum YASMIN berhasil mengawal pemulangan delapan pekerja migran sektor domestik asal Jawa Timur dan Nusa Tenggara Barat yang sempat tertahan dokumennya di wilayah Selangor, Malaysia.

Manager Advokasi YASMIN, Vicky, memaparkan bahwa pendampingan dilakukan secara maraton melalui koordinasi lintas batas dengan KBRI Kuala Lumpur dan jejaring serikat buruh migran setempat pasca keluarga korban melapor melalui saluran siaga pengaduan online YASMIN.

"Selain memastikan dokumen SPLP (Surat Perjalanan Laksana Paspor) diterbitkan dan kepulangan aman tiba di tanah air, tim kuasa hukum YASMIN juga berhasil menuntut pemenuhan hak upah tertunggak senilai total RM 64.000 dari pihak majikan," tegas Vicky di Terminal 3 Bandara Soekarno-Hatta.

YASMIN terus mengingatkan kepada calon pekerja migran dan keluarganya agar senantiasa mendokumentasikan salinan perjanjian penempatan dan kontrak kerja resmi guna memudahkan proses advokasi jika terjadi pelanggaran hak ketenagakerjaan di negara tujuan.`,
    author: 'Tim Advokasi Hukum YASMIN',
    imageUrl: '/images/imigran.jpg',
    dispatchNo: 'YSM/RLS/2026/09-03',
    locationTag: 'Jakarta & Selangor',
  },
];

export function getArticlePath(article: Pick<ArticleItem, 'id' | 'slug'>): string {
  const identifier = article.slug?.trim() || article.id;
  return `/berita/${encodeURIComponent(identifier)}`;
}
