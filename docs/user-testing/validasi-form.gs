/**
 * Membuat Google Form validasi awal ke calon user (PLAN bagian 3): apakah mereka belajar dengan menjelaskan,
 * dan apa kesulitannya. Hasilnya dipakai sebagai bukti di Subbab 1.2 dan 1.4 laporan.
 *
 * Pertanyaan tentang kebiasaan dan kesulitan ada di halaman pertama, sebelum ide aplikasi dijelaskan,
 * supaya jawaban tentang masalah tidak terpengaruh oleh ide aplikasinya.
 *
 * Cara pakai:
 * 1. Buka https://script.google.com, lalu klik "New project".
 * 2. Hapus isi editor, tempel seluruh file ini, lalu simpan.
 * 3. Pilih fungsi buatFormValidasi, lalu klik Run. Izinkan akses Google Forms saat diminta.
 * 4. Buka "Execution log". Di sana ada link untuk mengedit form dan link untuk responden.
 *
 * Setiap kali dijalankan, skrip ini membuat form baru. Jangan jalankan dua kali kecuali memang perlu form baru.
 */
function buatFormValidasi() {
  const form = FormApp.create('Survei singkat: belajar dengan cara menjelaskan');
  form.setDescription(
    'Survei ini untuk final project mata kuliah Speech Recognition di BINUS. ' +
    'Isinya 7 pertanyaan singkat, sekitar 2 menit, dan tidak menanyakan nama atau email. ' +
    'Jawab sesuai kebiasaanmu sendiri, karena tidak ada jawaban yang benar atau salah.'
  );
  form.setCollectEmail(false);
  form.setProgressBar(true);
  form.setConfirmationMessage('Terima kasih! Jawabanmu sudah tersimpan.');

  // Halaman 1: kebiasaan dan kesulitan belajar
  form.addMultipleChoiceItem()
    .setTitle('1. Kamu mahasiswa jurusan apa?')
    .setChoiceValues(['Computer Science', 'Jurusan IT lain', 'Bukan jurusan IT'])
    .setRequired(true);
  form.addMultipleChoiceItem()
    .setTitle('2. Saat belajar untuk ujian, seberapa sering kamu mencoba menjelaskan materi dengan kata-katamu sendiri?')
    .setHelpText('Misalnya ke teman, ke diri sendiri, atau sambil menulis.')
    .setChoiceValues(['Hampir selalu', 'Sering', 'Kadang-kadang', 'Jarang', 'Tidak pernah'])
    .setRequired(true);
  form.addMultipleChoiceItem()
    .setTitle('3. Pernahkah kamu merasa sudah paham setelah membaca materi, tetapi kesulitan saat harus menjelaskannya?')
    .setHelpText('Misalnya saat ujian esai, presentasi, atau ditanya teman.')
    .setChoiceValues(['Sering', 'Kadang-kadang', 'Jarang', 'Tidak pernah'])
    .setRequired(true);
  form.addCheckboxItem()
    .setTitle('4. Kalau kamu mencoba menjelaskan materi sendirian, apa saja yang sulit?')
    .setHelpText('Pilih semua yang sesuai.')
    .setChoiceValues([
      'Tidak tahu konsep penting mana yang terlewat',
      'Memakai istilah teknis tanpa bisa menjelaskan artinya',
      'Penjelasanku tersendat atau banyak "eee", "kayak", "gitu"',
      'Tidak ada yang memberi masukan apakah penjelasanku sudah benar',
      'Tidak ada teman atau mentor yang bisa diajak latihan',
      'Sulit tahu apakah penjelasanku membaik setelah diulang',
      'Aku tidak pernah mencoba menjelaskan sendirian',
    ])
    .showOtherOption(true)
    .setRequired(true);
  form.addParagraphTextItem()
    .setTitle('5. Ceritakan singkat: apa yang paling menyulitkanmu saat mencoba menjelaskan materi? (boleh dikosongkan)')
    .setRequired(false);

  // Halaman 2: ide aplikasi, baru dijelaskan setelah pertanyaan tentang masalah
  form.addPageBreakItem()
    .setTitle('Ide aplikasi')
    .setHelpText(
      'Bayangkan aplikasi di laptop yang mendengarkanmu menjelaskan satu topik selama 2–5 menit. ' +
      'Aplikasi ini menuliskan ucapanmu secara langsung dan mencentang konsep yang sudah kamu bahas. ' +
      'Setelah selesai, aplikasi memberi masukan tentang konsep yang terlewat, istilah yang belum dijelaskan, ' +
      'dan bagian yang kurang lancar.'
    );
  form.addScaleItem()
    .setTitle('6. Kalau aplikasi seperti ini tersedia, seberapa mungkin kamu memakainya saat persiapan ujian?')
    .setBounds(1, 5)
    .setLabels('Tidak mungkin', 'Sangat mungkin')
    .setRequired(true);
  form.addParagraphTextItem()
    .setTitle('7. Apa alasan utamamu? (boleh dikosongkan)')
    .setRequired(false);

  Logger.log('Link edit: ' + form.getEditUrl());
  Logger.log('Link untuk responden: ' + form.getPublishedUrl());
}
