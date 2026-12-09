-- =====================================================
-- FloraGuard - Ek veri 2: tür toprak tipleri
-- tablolar.sql ve seed.sql sonrasında çalıştırın (tekrar çalıştırılabilir).
-- =====================================================
UPDATE species s
SET soil_type = v.soil
FROM (VALUES
  (1,'orchid_bark'),(2,'peaty'),(3,'peaty'),(4,'peaty'),(5,'sandy'),
  (6,'sandy'),(7,'peaty'),(8,'sandy'),(9,'well_drained'),(10,'peaty'),
  (11,'sandy'),(12,'sandy'),(13,'sandy'),(14,'sandy'),(15,'sandy'),
  (16,'sandy'),(17,'sandy'),(18,'sandy'),(19,'well_drained'),(20,'sandy'),
  (21,'loamy'),(22,'sandy'),(23,'well_drained'),(24,'peaty'),(25,'well_drained'),
  (26,'well_drained'),(27,'loamy'),(28,'loamy'),(29,'peaty'),(30,'well_drained'),
  (31,'loamy'),(32,'loamy'),(33,'loamy'),(34,'loamy'),(35,'loamy'),
  (36,'loamy'),(37,'well_drained'),(38,'loamy'),(39,'loamy'),(40,'loamy'),
  (41,'loamy'),(42,'well_drained'),(43,'sandy'),(44,'sandy'),(45,'loamy'),
  (46,'loamy'),(47,'sandy'),(48,'loamy'),(49,'sandy'),(50,'well_drained')
) AS v(id, soil)
WHERE s.id = v.id;

-- =====================================================
-- Sulama hatırlatmaları (her aktif bitki için sıradaki sulama tarihi)
-- fn_next_watering_date fonksiyonu gerekir (functions.sql)
-- =====================================================
INSERT INTO reminders (user_plant_id, reminder_type, remind_date, message, is_sent)
SELECT up.id,
       'watering',
       fn_next_watering_date(up.id),
       format('%s için sulama zamanı', COALESCE(up.nickname, 'Bitkin')),
       fn_next_watering_date(up.id) < CURRENT_DATE
FROM user_plants up
WHERE up.is_active
  AND fn_next_watering_date(up.id) IS NOT NULL
ON CONFLICT DO NOTHING;

-- =====================================================
-- Hastalıkların dış API / LLM eşleştirmesi için İngilizce adları
-- (genel adlardır; kullanılan servis farklı yazarsa burası güncellenir)
-- =====================================================
UPDATE diseases d
SET external_api_name = v.en_name
FROM (VALUES
  ('Külleme',              'Powdery mildew'),
  ('Mildiyö',              'Downy mildew'),
  ('Gri Küf',              'Gray mold'),
  ('Kök Çürümesi',         'Root rot'),
  ('Yaprak Lekesi',        'Leaf spot'),
  ('Pas Hastalığı',        'Rust'),
  ('Yaprak Yanıklığı',     'Leaf blight'),
  ('Kırmızı Örümcek',      'Spider mites'),
  ('Yaprak Biti',          'Aphids'),
  ('Unlu Bit',             'Mealybugs'),
  ('Beyaz Sinek',          'Whitefly'),
  ('Fusarium Solgunluğu',  'Fusarium wilt'),
  ('Kabuklu Bit',          'Scale insects'),
  ('Zeytin Halkalı Leke',  'Olive peacock spot')
) AS v(tr_name, en_name)
WHERE d.name = v.tr_name;