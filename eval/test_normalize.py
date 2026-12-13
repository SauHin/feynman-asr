from normalize import normalize


def test_spelling_variants_become_equal():
    assert normalize("Loss-nya di sini, network-nya!") == normalize("lossnya disini networknya")
    assert normalize("loss nya turun") == ["lossnya", "turun"]
    assert normalize("Back propagation pakai data set") == ["backpropagation", "pakai", "dataset"]


def test_number_words_become_digits():
    assert normalize("frame dua puluh lima milidetik, tiap sepuluh") == ["frame", "25", "milidetik", "tiap", "10"]
    assert normalize("dua belas koefisien, tiga puluh sembilan angka") == ["12", "koefisien", "39", "angka"]
    assert normalize("dikali seratus persen") == normalize("dikali 100%")
    assert normalize("50 ribu rupiah") == normalize("lima puluh ribu rupiah") == normalize("Rp50.000") == ["50000", "rupiah"]
    assert normalize("Rp50 .000, keluar seratus ribu") == ["50000", "rupiah", "keluar", "100000"]
    assert normalize("Rp1.000.000") == ["1000000", "rupiah"]
    assert normalize("empat puluh tiga persen") == normalize("43 %")
    assert normalize("seribu dua ratus lima, dua ribu sebelas") == ["1205", "2011"]
    assert normalize("label satu dan nol") == ["label", "1", "dan", "0"]
    assert normalize("dua tiga kali") == ["2", "3", "kali"]
    assert normalize("salah satu, dua-duanya") == normalize("salah 1, dua duanya")


def test_decimal_comma_and_thousand_dot_match_spoken_numbers():
    assert normalize("tiga koma lima detik") == normalize("3,5 detik") == ["3", "koma", "5", "detik"]
    assert normalize("seribu dua ratus kata") == normalize("1.200 kata") == ["1200", "kata"]
    assert normalize("akhir kalimat 3. Lalu 4,") == ["akhir", "kalimat", "3", "lalu", "4"]


def test_spoken_forms_match_standard_forms():
    assert normalize("pake kalo udah gak bener") == normalize("pakai kalau sudah nggak benar")
    assert normalize("kek gitu") == ["kayak", "gitu"]


def test_vocal_fillers_are_dropped_but_lexical_fillers_stay():
    assert normalize("Eee jadi, emm, kayak gitu") == ["jadi", "kayak", "gitu"]
    assert normalize("e-learning") == ["e", "learning"]


def test_capital_acronyms_are_not_vocal_fillers():
    assert normalize("Hmm, model HMM-GMM dilatih pakai EM, hmm.") == ["model", "hmm", "gmm", "dilatih", "pakai", "em"]
    assert normalize("<eee> HMM") == ["hmm"]
