/**
 * Membuat Google Form kuesioner user testing dari docs/user-testing/kuesioner.md.
 *
 * Cara pakai:
 * 1. Buka https://script.google.com, lalu klik "New project".
 * 2. Hapus isi editor, tempel seluruh file ini, lalu simpan.
 * 3. Pilih fungsi buatKuesioner, lalu klik Run. Izinkan akses Google Forms saat diminta.
 * 4. Buka "Execution log". Di sana ada link untuk mengedit form dan link untuk peserta.
 *
 * Setiap kali dijalankan, skrip ini membuat form baru. Jangan jalankan dua kali kecuali memang perlu form baru.
 */
function buatKuesioner() {
  const form = FormApp.create('Kuesioner user testing Feynman Speech Coach');
  form.setDescription(
    'Isi setelah kamu selesai mencoba aplikasi. Waktunya sekitar 5 menit. ' +
    'Form ini tidak menanyakan nama atau email. Tidak ada jawaban benar atau salah, jadi jawab sejujurnya.'
  );
  form.setCollectEmail(false);
  form.setProgressBar(true);
  form.setConfirmationMessage('Terima kasih! Jawabanmu sudah tersimpan.');

  // Identitas
  form.addTextItem()
    .setTitle('Kode peserta')
    .setHelpText('Diisi peneliti, misalnya P01.')
    .setRequired(true)
    .setValidation(FormApp.createTextValidation()
      .requireTextMatchesPattern('P[0-9]{2}')
      .setHelpText('Format kode: P lalu dua angka, misalnya P01.')
      .build());
  form.addMultipleChoiceItem()
    .setTitle('Semester saat ini')
    .setChoiceValues(['1', '2', '3', '4', '5', '6', '7', '8 ke atas'])
    .setRequired(true);

  // Bagian A: penilaian aplikasi
  form.addPageBreakItem()
    .setTitle('Bagian A: penilaian aplikasi')
    .setHelpText('1 = sangat tidak setuju, 5 = sangat setuju.');
  const bagianA = [
    ['A1', 'Panduan di aplikasi cukup untuk membuat saya paham apa aplikasi ini dan cara memakainya.'],
    ['A2', 'Transkrip muncul cukup cepat saat saya bicara.'],
    ['A3', 'Transkrip, termasuk istilah teknis, cukup akurat.'],
    ['A4', 'Checklist konsep membantu saya tahu apa yang belum dibahas.'],
    ['A5', 'Tampilan live tidak mengganggu konsentrasi saat menjelaskan.'],
    ['A6', 'Feedback membantu saya menemukan bagian yang belum saya pahami.'],
    ['A7', 'Feedback sesuai dengan apa yang sebenarnya saya jelaskan.'],
    ['A8', 'Saya akan memakai aplikasi ini untuk belajar.'],
  ];
  bagianA.forEach(([kode, teks]) => skala(form, kode + '. ' + teks, 'Sangat tidak setuju', 'Sangat setuju'));

  // Bagian B: keyakinan setelah sesi
  form.addPageBreakItem().setTitle('Bagian B: keyakinan setelah sesi');
  skala(form, 'B1. Seberapa yakin kamu bisa menjelaskan topik tadi ke teman tanpa melihat catatan?',
    'Sama sekali tidak yakin', 'Sangat yakin');

  // Bagian C: System Usability Scale
  form.addPageBreakItem()
    .setTitle('Bagian C: kemudahan pemakaian')
    .setHelpText('Sepuluh pernyataan singkat tentang pengalamanmu memakai aplikasi. 1 = sangat tidak setuju, 5 = sangat setuju.');
  const bagianC = [
    ['C1', 'Saya rasa saya akan sering memakai aplikasi ini.'],
    ['C2', 'Saya merasa aplikasi ini rumit tanpa alasan yang jelas.'],
    ['C3', 'Saya merasa aplikasi ini mudah dipakai.'],
    ['C4', 'Saya rasa saya butuh bantuan orang yang paham teknis untuk bisa memakai aplikasi ini.'],
    ['C5', 'Saya merasa fitur-fitur di aplikasi ini menyatu dengan baik.'],
    ['C6', 'Saya merasa ada terlalu banyak hal yang tidak konsisten di aplikasi ini.'],
    ['C7', 'Saya rasa kebanyakan orang bisa cepat belajar memakai aplikasi ini.'],
    ['C8', 'Saya merasa aplikasi ini merepotkan untuk dipakai.'],
    ['C9', 'Saya merasa yakin saat memakai aplikasi ini.'],
    ['C10', 'Saya perlu mempelajari banyak hal sebelum bisa memakai aplikasi ini.'],
  ];
  bagianC.forEach(([kode, teks]) => skala(form, kode + '. ' + teks, 'Sangat tidak setuju', 'Sangat setuju'));
  // Tidak ada kolom komentar bebas: pertanyaan terbuka ditanyakan di wawancara, supaya peserta tidak menjawab dua kali.

  Logger.log('Link edit: ' + form.getEditUrl());
  Logger.log('Link untuk peserta: ' + form.getPublishedUrl());
}

function skala(form, judul, kiri, kanan) {
  form.addScaleItem().setTitle(judul).setBounds(1, 5).setLabels(kiri, kanan).setRequired(true);
}
