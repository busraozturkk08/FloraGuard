-- ============================================
-- FloraGuard seed.sql
-- Sıra: species -> diseases -> species_diseases
-- Sadece tablolar.sql çalıştırıldıktan sonra, BOŞ veritabanında çalıştır
-- ============================================

-- ===== species (1-10: ev bitkileri) =====
INSERT INTO species
    (common_name, scientific_name, watering_interval_days, light_need, min_temp_c, care_notes, habitat)
VALUES
('Orkide', 'Phalaenopsis', 7, 'medium', 15, 'Dolaylı ışık sever. Kökleri çürümesin diye suyu bekletme.', 'indoor'),
('Monstera', 'Monstera deliciosa', 7, 'medium', 12, 'Üst toprak kuruyunca sula. Yapraklarını nemli bezle sil.', 'indoor'),
('Ficus', 'Ficus benjamina', 7, 'medium', 10, 'Yer değiştirmeyi sevmez, yaprak dökebilir.', 'indoor'),
('Barış Çiçeği', 'Spathiphyllum', 5, 'low', 12, 'Susayınca yaprakları sarkar. Az ışıkta da yaşar.', 'indoor'),
('Aloe Vera', 'Aloe vera', 14, 'high', 5, 'Fazla sudan çürür. Toprak tamamen kurusun.', 'indoor'),
('Kaktüs', 'Cactaceae', 21, 'high', 5, 'Kışın neredeyse hiç sulama.', 'indoor'),
('Pothos', 'Epipremnum aureum', 7, 'low', 12, 'Dayanıklıdır, az ışıkta da büyür.', 'indoor'),
('Yılan Bitkisi', 'Sansevieria trifasciata', 14, 'low', 10, 'Çok az sulama ister, ihmale dayanıklıdır.', 'indoor'),
('Zamioculcas', 'Zamioculcas zamiifolia', 14, 'low', 10, 'Kalın kökleri su depolar, az sula.', 'indoor'),
('Kauçuk Bitkisi', 'Ficus elastica', 7, 'medium', 10, 'Yapraklarını silerek parlak tut.', 'indoor');

-- ===== species (11-20: sukulent ve kaktüs) =====
INSERT INTO species
    (common_name, scientific_name, watering_interval_days, light_need, min_temp_c, care_notes, habitat)
VALUES
('Echeveria', 'Echeveria elegans', 14, 'high', 5, 'Rozet yapraklarına su değdirme, çürür. Bol güneş sever.', 'indoor'),
('Jade Bitkisi', 'Crassula ovata', 14, 'high', 7, 'Yaprakları buruşunca sula. Kışın sulamayı azalt.', 'indoor'),
('Haworthia', 'Haworthiopsis attenuata', 14, 'medium', 7, 'Direkt öğle güneşinde yanar. Az sulama yeterli.', 'indoor'),
('Sedum', 'Sedum morganianum', 14, 'high', 5, 'Yaprakları kolay dökülür, dokunmaktan kaçın.', 'both'),
('Ay Kaktüsü', 'Gymnocalycium mihanovichii', 21, 'high', 8, 'Aşılı bitkidir, kışın çok az su ister.', 'indoor'),
('Opuntia', 'Opuntia ficus-indica', 21, 'high', 0, 'Dışarıda yaşayabilir, don almayan yerde tut.', 'both'),
('Agave', 'Agave americana', 21, 'high', -5, 'Dışarıya dayanıklıdır, çok az su ister.', 'outdoor'),
('Lithops', 'Lithops', 28, 'high', 5, 'Yaşayan taş. Büyüme döneminde bile çok az sula.', 'indoor'),
('Dracaena', 'Dracaena marginata', 7, 'medium', 10, 'Florür ve klora hassastır, bekletilmiş su kullan.', 'indoor'),
('Kalanşo', 'Kalanchoe blossfeldiana', 10, 'high', 10, 'Az sulama, bol ışık ister. Kış başında çiçek açar.', 'indoor');

-- ===== species (21-30: bahçe çiçekleri) =====
INSERT INTO species
    (common_name, scientific_name, watering_interval_days, light_need, min_temp_c, care_notes, habitat)
VALUES
('Gül', 'Rosa', 3, 'high', -15, 'Sabah sula, yaprakları ıslatma. Mantar hastalıklarına yatkındır.', 'outdoor'),
('Lavanta', 'Lavandula angustifolia', 10, 'high', -10, 'Kurak sever, fazla su kökünü çürütür.', 'outdoor'),
('Begonvil', 'Bougainvillea glabra', 5, 'high', 5, 'Don almamalı. Kuru dönemde çiçek açar, az sula.', 'outdoor'),
('Ortanca', 'Hydrangea macrophylla', 3, 'medium', -10, 'Toprağı sürekli nemli tutar. Yarı gölgeyi sever.', 'outdoor'),
('Petunya', 'Petunia hybrida', 2, 'high', 2, 'Sıcakta hızlı kurur. Solan çiçekleri ayıkla.', 'outdoor'),
('Sardunya', 'Pelargonium hortorum', 5, 'high', 3, 'Üstü kuruyunca sula. Kışın içeri alınabilir.', 'both'),
('Kasımpatı', 'Chrysanthemum morifolium', 4, 'high', -5, 'Sonbaharda çiçek açar. Yaprak hastalıklarına dikkat.', 'outdoor'),
('Lale', 'Tulipa gesneriana', 7, 'high', -20, 'Soğanı sonbaharda dikilir. Çiçeklenme sonrası su azaltılır.', 'outdoor'),
('Menekşe', 'Viola odorata', 4, 'medium', -10, 'Yarı gölge sever, toprağı hafif nemli tut.', 'outdoor'),
('Yasemin', 'Jasminum officinale', 5, 'high', -5, 'Tırmanıcıdır, destek ister. Yaz boyunca düzenli sula.', 'outdoor');

-- ===== species (31-40: sebze ve meyve) =====
INSERT INTO species
    (common_name, scientific_name, watering_interval_days, light_need, min_temp_c, care_notes, habitat)
VALUES
('Domates', 'Solanum lycopersicum', 2, 'high', 5, 'Düzenli sula, yaprakları ıslatma. Mildiyö ve yaprak yanıklığına yatkındır.', 'outdoor'),
('Biber', 'Capsicum annuum', 3, 'high', 8, 'Sıcak sever, 10 derecenin altında gelişimi durur.', 'outdoor'),
('Salatalık', 'Cucumis sativus', 2, 'high', 8, 'Bol su ister, tırmanması için destek ver.', 'outdoor'),
('Patlıcan', 'Solanum melongena', 3, 'high', 10, 'Sıcak ve güneşli yer ister, soğuğa çok hassastır.', 'outdoor'),
('Marul', 'Lactuca sativa', 2, 'medium', 0, 'Serin havayı sever, sıcakta çiçeğe kalkar.', 'outdoor'),
('Çilek', 'Fragaria ananassa', 3, 'high', -10, 'Meyveleri toprağa değmesin. Gri küfe yatkındır.', 'both'),
('Limon', 'Citrus limon', 7, 'high', 2, 'Don almamalı, kışın içeri alınabilir. Saksıda da yetişir.', 'both'),
('Kabak', 'Cucurbita pepo', 3, 'high', 8, 'Geniş alan ister. Külleme hastalığına yatkındır.', 'outdoor'),
('Turp', 'Raphanus sativus', 2, 'medium', 0, 'Hızlı büyür, toprak kurursa acılaşır.', 'outdoor'),
('Fasulye', 'Phaseolus vulgaris', 3, 'high', 8, 'Don almamalı. Tırmanıcı çeşitlerde destek gerekir.', 'outdoor');

-- ===== species (41-50: aromatik otlar ve diğerleri) =====
INSERT INTO species
    (common_name, scientific_name, watering_interval_days, light_need, min_temp_c, care_notes, habitat)
VALUES
('Nane', 'Mentha spicata', 3, 'medium', -15, 'Hızlı yayılır, saksıda tutmak daha kolaydır. Toprağı nemli sever.', 'both'),
('Fesleğen', 'Ocimum basilicum', 2, 'high', 10, 'Soğuğa çok hassastır. Çiçek tomurcuklarını kopar, yaprak verimi artar.', 'both'),
('Biberiye', 'Salvia rosmarinus', 10, 'high', -5, 'Kurak sever, fazla su kökünü çürütür.', 'both'),
('Kekik', 'Thymus vulgaris', 10, 'high', -15, 'Az su ve bol güneş ister. Kireçli toprağı sever.', 'both'),
('Maydanoz', 'Petroselinum crispum', 3, 'medium', -5, 'Toprağı nemli tut. Tohumu geç çimlenir.', 'both'),
('Dereotu', 'Anethum graveolens', 3, 'high', 0, 'Yerinden oynatılmayı sevmez, doğrudan tohumla ekilir.', 'outdoor'),
('Adaçayı', 'Salvia officinalis', 7, 'high', -10, 'Kurak sever, iyi drenaj ister.', 'both'),
('Melisa', 'Melissa officinalis', 4, 'medium', -10, 'Yarı gölgede de yetişir. Hızlı yayılır.', 'both'),
('Aloe Arborescens', 'Aloe arborescens', 14, 'high', 0, 'Aloe veradan dayanıklıdır, dışarıda da yaşar.', 'both'),
('Zeytin', 'Olea europaea', 14, 'high', -5, 'Kuraklığa dayanıklıdır. Saksıda ve bahçede yetişir.', 'both');

-- ===== diseases (14 hastalık) =====
INSERT INTO diseases
    (name, symptoms, treatment, risk_min_humidity, risk_max_humidity, risk_min_temp_c, risk_max_temp_c)
VALUES
('Külleme', 'Yaprakların üstünde beyaz, unumsu tabaka oluşur.', 'Hasta yaprakları kopar, havalandırmayı artır. Kükürt veya potasyum bikarbonat bazlı fungisit uygula.', 40, 80, 15, 28),
('Mildiyö', 'Yaprağın üstünde sarı lekeler, altında gri-mor küf görülür.', 'Hasta yaprakları uzaklaştır, yaprakları ıslatmadan sula. Bakır bazlı fungisit uygula.', 85, 100, 10, 24),
('Gri Küf', 'Çiçek, meyve ve yapraklarda gri tüylü küf oluşur.', 'Etkilenen kısımları kes ve at. Ortamı havalandır, fazla nemi azalt. Uygun fungisit kullan.', 85, 100, 10, 22),
('Kök Çürümesi', 'Yapraklar sararır ve solar, kökler kahverengi ve yumuşak olur.', 'Sulamayı azalt, saksıyı drenajlı toprağa al, çürük kökleri kes. Ağır vakada bitki kurtarılamayabilir.', 70, 100, 10, 30),
('Yaprak Lekesi', 'Yapraklarda kahverengi veya siyah, çevresi sarı leke oluşur.', 'Lekeli yaprakları topla, üstten sulamayı bırak. Bakır bazlı preparat uygula.', 80, 100, 18, 30),
('Pas Hastalığı', 'Yaprak altında turuncu-kahverengi toz kümeleri çıkar.', 'Hasta yaprakları imha et, yaprak ıslaklığını azalt. Fungisit uygula.', 80, 100, 15, 25),
('Yaprak Yanıklığı', 'Yapraklarda koyu, su emmiş görünümlü lekeler hızla yayılır.', 'Hasta bitkileri uzaklaştır, yağmurlu havada koruma uygula. Bakır bazlı fungisit kullan.', 90, 100, 10, 22),
('Kırmızı Örümcek', 'Yapraklarda ince ağ, küçük sarı noktalar ve kuruma görülür.', 'Yaprakları suyla yıka, nemi artır. Sabunlu su veya akarisit uygula.', 0, 50, 27, 40),
('Yaprak Biti', 'Taze sürgünlerde küçük yeşil-siyah böcekler, yapraklarda kıvrılma ve yapışkan tabaka olur.', 'Basınçlı su veya sabunlu su ile temizle. Gerekirse sistemik insektisit kullan.', 40, 80, 18, 28),
('Unlu Bit', 'Yaprak koltuklarında pamuğa benzer beyaz kümeler olur.', 'Alkollü pamukla temizle, sabunlu su uygula. Bitkiyi diğerlerinden ayır.', 50, 80, 20, 32),
('Beyaz Sinek', 'Yaprak altında küçük beyaz uçuşan sinekler, yaprakta sararma görülür.', 'Sarı yapışkan tuzak kullan, yaprak altlarını yıka. Gerekirse insektisit uygula.', 50, 85, 21, 32),
('Fusarium Solgunluğu', 'Alt yapraklardan başlayan sararma ve solma, kesilen gövdede kahverengi damarlar görülür.', 'Hasta bitkiyi sök ve at. Aynı toprağa tekrar dikme, dayanıklı çeşit seç.', 60, 100, 25, 32),
('Kabuklu Bit', 'Dal ve yaprakta kabuk benzeri kahverengi kabarcıklar ve yapışkan tabaka olur.', 'Fırça ile temizle, bahçe yağı veya sabunlu su uygula. Ağır istilada insektisit kullan.', 40, 80, 18, 32),
('Zeytin Halkalı Leke', 'Zeytin yapraklarında sarı halkalı koyu lekeler ve yaprak dökümü görülür.', 'Hasta yaprakları topla, sonbahar ve ilkbaharda bakırlı ilaçlama yap.', 80, 100, 10, 20);

-- ===== species_diseases (1. parça: ev bitkileri ve sukulentler) =====
INSERT INTO species_diseases (species_id, disease_id)
SELECT s.id, d.id
FROM (VALUES
    ('Orkide', 'Kök Çürümesi'), ('Orkide', 'Unlu Bit'), ('Orkide', 'Kırmızı Örümcek'),
    ('Monstera', 'Kök Çürümesi'), ('Monstera', 'Unlu Bit'), ('Monstera', 'Kırmızı Örümcek'),
    ('Ficus', 'Kabuklu Bit'), ('Ficus', 'Yaprak Lekesi'), ('Ficus', 'Kök Çürümesi'),
    ('Barış Çiçeği', 'Kök Çürümesi'), ('Barış Çiçeği', 'Unlu Bit'), ('Barış Çiçeği', 'Kırmızı Örümcek'),
    ('Aloe Vera', 'Kök Çürümesi'), ('Aloe Vera', 'Unlu Bit'),
    ('Kaktüs', 'Kök Çürümesi'), ('Kaktüs', 'Unlu Bit'),
    ('Pothos', 'Kök Çürümesi'), ('Pothos', 'Unlu Bit'), ('Pothos', 'Kırmızı Örümcek'),
    ('Yılan Bitkisi', 'Kök Çürümesi'), ('Yılan Bitkisi', 'Unlu Bit'),
    ('Zamioculcas', 'Kök Çürümesi'), ('Zamioculcas', 'Unlu Bit'),
    ('Kauçuk Bitkisi', 'Kabuklu Bit'), ('Kauçuk Bitkisi', 'Yaprak Lekesi'), ('Kauçuk Bitkisi', 'Kök Çürümesi'),
    ('Echeveria', 'Kök Çürümesi'), ('Echeveria', 'Unlu Bit'),
    ('Jade Bitkisi', 'Kök Çürümesi'), ('Jade Bitkisi', 'Unlu Bit'),
    ('Haworthia', 'Kök Çürümesi'), ('Haworthia', 'Unlu Bit'),
    ('Sedum', 'Kök Çürümesi'), ('Sedum', 'Unlu Bit'),
    ('Ay Kaktüsü', 'Kök Çürümesi'), ('Ay Kaktüsü', 'Unlu Bit'),
    ('Opuntia', 'Kök Çürümesi'), ('Opuntia', 'Unlu Bit'),
    ('Agave', 'Kök Çürümesi'), ('Agave', 'Unlu Bit'),
    ('Lithops', 'Kök Çürümesi'), ('Lithops', 'Unlu Bit'),
    ('Dracaena', 'Kök Çürümesi'), ('Dracaena', 'Unlu Bit'), ('Dracaena', 'Kırmızı Örümcek'),
    ('Kalanşo', 'Kök Çürümesi'), ('Kalanşo', 'Unlu Bit'),
    ('Aloe Arborescens', 'Kök Çürümesi'), ('Aloe Arborescens', 'Unlu Bit'),
    ('Yasemin', 'Kabuklu Bit'), ('Yasemin', 'Yaprak Lekesi'), ('Yasemin', 'Kök Çürümesi'),
    ('Sardunya', 'Beyaz Sinek'), ('Sardunya', 'Gri Küf'), ('Sardunya', 'Pas Hastalığı')
) AS v(species_name, disease_name)
JOIN species  s ON s.common_name = v.species_name
JOIN diseases d ON d.name        = v.disease_name;

-- ===== species_diseases (2. parça: bahçe, sebze, meyve ve otlar) =====
INSERT INTO species_diseases (species_id, disease_id)
SELECT s.id, d.id
FROM (VALUES
    ('Gül', 'Külleme'), ('Gül', 'Pas Hastalığı'), ('Gül', 'Yaprak Lekesi'), ('Gül', 'Gri Küf'), ('Gül', 'Yaprak Biti'),
    ('Lavanta', 'Kök Çürümesi'), ('Lavanta', 'Külleme'),
    ('Begonvil', 'Beyaz Sinek'), ('Begonvil', 'Yaprak Biti'), ('Begonvil', 'Kök Çürümesi'),
    ('Ortanca', 'Külleme'), ('Ortanca', 'Gri Küf'), ('Ortanca', 'Yaprak Lekesi'),
    ('Petunya', 'Gri Küf'), ('Petunya', 'Beyaz Sinek'), ('Petunya', 'Yaprak Biti'),
    ('Kasımpatı', 'Külleme'), ('Kasımpatı', 'Pas Hastalığı'), ('Kasımpatı', 'Yaprak Biti'),
    ('Lale', 'Gri Küf'), ('Lale', 'Fusarium Solgunluğu'),
    ('Menekşe', 'Yaprak Lekesi'), ('Menekşe', 'Gri Küf'), ('Menekşe', 'Kök Çürümesi'),
    ('Domates', 'Yaprak Yanıklığı'), ('Domates', 'Beyaz Sinek'), ('Domates', 'Fusarium Solgunluğu'), ('Domates', 'Yaprak Biti'),
    ('Biber', 'Yaprak Yanıklığı'), ('Biber', 'Beyaz Sinek'), ('Biber', 'Yaprak Biti'),
    ('Salatalık', 'Külleme'), ('Salatalık', 'Mildiyö'), ('Salatalık', 'Kırmızı Örümcek'),
    ('Patlıcan', 'Fusarium Solgunluğu'), ('Patlıcan', 'Beyaz Sinek'), ('Patlıcan', 'Kırmızı Örümcek'),
    ('Marul', 'Mildiyö'), ('Marul', 'Gri Küf'), ('Marul', 'Yaprak Biti'),
    ('Çilek', 'Gri Küf'), ('Çilek', 'Külleme'), ('Çilek', 'Yaprak Lekesi'),
    ('Limon', 'Kabuklu Bit'), ('Limon', 'Yaprak Biti'), ('Limon', 'Kök Çürümesi'),
    ('Kabak', 'Külleme'), ('Kabak', 'Mildiyö'), ('Kabak', 'Kırmızı Örümcek'),
    ('Turp', 'Mildiyö'), ('Turp', 'Yaprak Biti'),
    ('Fasulye', 'Pas Hastalığı'), ('Fasulye', 'Mildiyö'), ('Fasulye', 'Yaprak Biti'),
    ('Nane', 'Pas Hastalığı'), ('Nane', 'Külleme'), ('Nane', 'Yaprak Lekesi'),
    ('Fesleğen', 'Fusarium Solgunluğu'), ('Fesleğen', 'Mildiyö'), ('Fesleğen', 'Yaprak Biti'),
    ('Biberiye', 'Kök Çürümesi'), ('Biberiye', 'Külleme'),
    ('Kekik', 'Kök Çürümesi'), ('Kekik', 'Külleme'),
    ('Maydanoz', 'Yaprak Lekesi'), ('Maydanoz', 'Külleme'), ('Maydanoz', 'Yaprak Biti'),
    ('Dereotu', 'Külleme'), ('Dereotu', 'Yaprak Biti'),
    ('Adaçayı', 'Kök Çürümesi'), ('Adaçayı', 'Külleme'),
    ('Melisa', 'Pas Hastalığı'), ('Melisa', 'Külleme'),
    ('Zeytin', 'Zeytin Halkalı Leke'), ('Zeytin', 'Kabuklu Bit'), ('Zeytin', 'Yaprak Biti')
) AS v(species_name, disease_name)
JOIN species  s ON s.common_name = v.species_name
JOIN diseases d ON d.name        = v.disease_name;


-- =====================================================
-- TEST VERİSİ (kullanıcılar, alanlar, bitkiler, sulama, hava)
-- Tüm test kullanıcılarının şifresi: Test1234
-- =====================================================

-- 1) Kullanıcılar (4 adet: 1 admin, 3 normal)
INSERT INTO users (full_name, email, password_hash, role) VALUES
('Admin Kullanıcı', 'admin@floraguard.com', '$2a$10$CJ3OGvr7SEqcvVaYWN8CEe3zPfXC84WcOkRGyfmIgQZ17T885XZ0q', 'admin'),
('Ayşe Yılmaz',     'ayse@example.com',     '$2a$10$CJ3OGvr7SEqcvVaYWN8CEe3zPfXC84WcOkRGyfmIgQZ17T885XZ0q', 'user'),
('Mehmet Demir',    'mehmet@example.com',   '$2a$10$CJ3OGvr7SEqcvVaYWN8CEe3zPfXC84WcOkRGyfmIgQZ17T885XZ0q', 'user'),
('Zeynep Kaya',     'zeynep@example.com',   '$2a$10$CJ3OGvr7SEqcvVaYWN8CEe3zPfXC84WcOkRGyfmIgQZ17T885XZ0q', 'user');

-- 2) Alanlar (8 adet)
INSERT INTO locations (user_id, name, location_type, city)
SELECT u.id, v.name, v.location_type, v.city
FROM (VALUES
  ('ayse@example.com',     'Ayşe - Salon',            'indoor',  'İstanbul'),
  ('ayse@example.com',     'Ayşe - Balkon',           'outdoor', 'İstanbul'),
  ('mehmet@example.com',   'Mehmet - Çalışma Odası',  'indoor',  'Ankara'),
  ('mehmet@example.com',   'Mehmet - Bahçe',          'outdoor', 'Ankara'),
  ('zeynep@example.com',   'Zeynep - Oturma Odası',   'indoor',  'İzmir'),
  ('zeynep@example.com',   'Zeynep - Sebze Bahçesi',  'outdoor', 'İzmir'),
  ('zeynep@example.com',   'Zeynep - Teras',          'outdoor', 'İzmir'),
  ('admin@floraguard.com', 'Admin - Ofis',            'indoor',  'İstanbul')
) AS v(email, name, location_type, city)
JOIN users u ON u.email = v.email;

-- 3) Kullanıcı bitkileri (12 adet)
-- species_id: 1-10 ev, 11-20 sukulent, 21-30 bahçe çiçeği, 31-40 sebze/meyve, 41-50 aromatik
INSERT INTO user_plants (location_id, species_id, nickname, planted_at, last_watered_at)
SELECT l.id, s.id, v.nickname,
       CURRENT_DATE - (v.planted_days_ago * INTERVAL '1 day'),
       NOW() - (v.watered_days_ago * INTERVAL '1 day')
FROM (VALUES
  ('Ayşe - Salon',           1, 'Salon Bitkim',     120, 3),
  ('Ayşe - Salon',           2, 'Köşe Yeşili',       90, 5),
  ('Ayşe - Balkon',         41, 'Fesleğenim',        40, 1),
  ('Mehmet - Çalışma Odası',11, 'Masa Kaktüsü',     200, 10),
  ('Mehmet - Bahçe',        21, 'Bahçe Gülü',       300, 2),
  ('Mehmet - Bahçe',        22, 'Sarı Çiçek',       150, 4),
  ('Zeynep - Oturma Odası',  3, 'Oturma Odası Bitkisi', 60, 6),
  ('Zeynep - Sebze Bahçesi',31, 'Domateslerim',      70, 1),
  ('Zeynep - Sebze Bahçesi',32, 'Biberlerim',        65, 2),
  ('Zeynep - Teras',        42, 'Nanem',             30, 2),
  ('Admin - Ofis',          12, 'Ofis Sukulenti',   100, 8),
  ('Ayşe - Balkon',         43, 'Kekiğim',           50, 4)
) AS v(location_name, species_id, nickname, planted_days_ago, watered_days_ago)
JOIN locations l ON l.name = v.location_name
JOIN species   s ON s.id   = v.species_id;

-- 4) Sulama kayıtları (24 adet, her bitkiye 2)
INSERT INTO watering_logs (user_plant_id, watered_at, amount_ml, note)
SELECT up.id, NOW() - (v.days_ago * INTERVAL '1 day'), v.amount_ml, v.note
FROM (VALUES
  ('Salon Bitkim',      3, 250, 'Normal sulama'),
  ('Salon Bitkim',     10, 250, NULL),
  ('Köşe Yeşili',       5, 200, NULL),
  ('Köşe Yeşili',      12, 200, 'Yapraklar biraz solgundu'),
  ('Fesleğenim',        1, 150, NULL),
  ('Fesleğenim',        3, 150, 'Sabah sulandı'),
  ('Masa Kaktüsü',     10,  50, 'Az su verildi'),
  ('Masa Kaktüsü',     30,  50, NULL),
  ('Bahçe Gülü',        2, 500, NULL),
  ('Bahçe Gülü',        5, 500, 'Yağmur yoktu'),
  ('Sarı Çiçek',        4, 400, NULL),
  ('Sarı Çiçek',        9, 400, NULL),
  ('Oturma Odası Bitkisi', 6, 300, NULL),
  ('Oturma Odası Bitkisi',13, 300, 'Toprak kuruydu'),
  ('Domateslerim',      1, 800, 'Akşam sulandı'),
  ('Domateslerim',      3, 800, NULL),
  ('Biberlerim',        2, 600, NULL),
  ('Biberlerim',        5, 600, NULL),
  ('Nanem',             2, 200, NULL),
  ('Nanem',             4, 200, 'Sıcak hava, sık sulandı'),
  ('Ofis Sukulenti',    8,  60, NULL),
  ('Ofis Sukulenti',   25,  60, NULL),
  ('Kekiğim',           4, 100, NULL),
  ('Kekiğim',          11, 100, NULL)
) AS v(nickname, days_ago, amount_ml, note)
JOIN user_plants up ON up.nickname = v.nickname;

-- 5) Hava durumu kayıtları (10 adet; bazıları bilerek riskli)
INSERT INTO weather_snapshots (city, temperature_c, humidity, rain_mm, fetched_at) VALUES
('İstanbul', 22.0, 85, 2.5, NOW() - INTERVAL '1 hour'),
('İstanbul', 18.5, 78, 0.0, NOW() - INTERVAL '1 day'),
('İstanbul', 25.0, 60, 0.0, NOW() - INTERVAL '2 days'),
('Ankara',   -3.0, 55, 0.0, NOW() - INTERVAL '1 hour'),
('Ankara',    4.0, 65, 1.2, NOW() - INTERVAL '1 day'),
('Ankara',   12.0, 45, 0.0, NOW() - INTERVAL '2 days'),
('İzmir',    28.0, 40, 0.0, NOW() - INTERVAL '1 hour'),
('İzmir',    24.0, 82, 4.0, NOW() - INTERVAL '1 day'),
('İzmir',    20.0, 70, 0.0, NOW() - INTERVAL '2 days'),
('İzmir',    30.5, 35, 0.0, NOW() - INTERVAL '3 days');