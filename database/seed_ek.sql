-- =====================================================
-- FloraGuard - Ek test verisi (teşhis, bitki tanıma, risk uyarısı)
-- functions.sql çalıştırıldıktan SONRA bir kez çalıştırın.
-- =====================================================

-- 1) Bitki tanıma kayıtları
INSERT INTO plant_identifications (user_id, species_id, image_path, llm_raw_result, confidence, status)
SELECT u.id, s.id, v.image_path, v.raw::jsonb, v.confidence, v.status
FROM (VALUES
  ('ayse@example.com',   'Monstera', 'uploads/test/monstera1.jpg',   '{"kaynak":"test","tur":"Monstera"}',     0.92, 'identified'),
  ('mehmet@example.com', 'Ficus',    'uploads/test/ficus1.jpg',      '{"kaynak":"test","tur":"Ficus"}',        0.81, 'identified'),
  ('zeynep@example.com', NULL,       'uploads/test/bilinmeyen1.jpg', '{"kaynak":"test","sonuc":"tanınamadı"}', 0.18, 'not_recognized')
) AS v(email, species_name, image_path, raw, confidence, status)
JOIN users u ON u.email = v.email
LEFT JOIN species s ON s.common_name = v.species_name;

-- 2) Teşhis kayıtları (hastalık, bitkinin türüne yatkın olanlardan seçilir)
INSERT INTO diagnoses (user_plant_id, disease_id, image_path, llm_raw_result, confidence, status)
SELECT up.id,
       CASE WHEN v.status = 'diagnosed' THEN
         (SELECT sd.disease_id FROM species_diseases sd
          WHERE sd.species_id = up.species_id ORDER BY sd.disease_id LIMIT 1)
       END,
       v.image_path, v.raw::jsonb, v.confidence, v.status
FROM (VALUES
  ('Domateslerim', 'uploads/test/domates_yaprak.jpg', '{"kaynak":"test"}', 0.78, 'diagnosed'),
  ('Bahçe Gülü',   'uploads/test/gul_yaprak.jpg',     '{"kaynak":"test"}', 0.84, 'diagnosed'),
  ('Salon Bitkim', 'uploads/test/salon1.jpg',         '{"kaynak":"test"}', 0.95, 'healthy'),
  ('Nanem',        'uploads/test/nane1.jpg',          '{"kaynak":"test"}', 0.22, 'not_recognized')
) AS v(nickname, image_path, raw, confidence, status)
JOIN user_plants up ON up.nickname = v.nickname;

-- 3) Risk uyarıları: dış mekân bitkileri, aynı şehrin hava kaydı, yatkın hastalık,
--    ve fn_disease_risk = true olanlar
INSERT INTO risk_alerts (user_plant_id, disease_id, weather_snapshot_id, message, is_read)
SELECT up.id, d.id, w.id,
       format('%s için %s riski: nem %%%s, sıcaklık %s°C', up.nickname, d.name, w.humidity, w.temperature_c),
       FALSE
FROM user_plants up
JOIN locations l ON l.id = up.location_id AND l.location_type = 'outdoor'
JOIN weather_snapshots w ON w.city = l.city
JOIN species_diseases sd ON sd.species_id = up.species_id
JOIN diseases d ON d.id = sd.disease_id
WHERE fn_disease_risk(d.id, w.temperature_c, w.humidity)
ORDER BY w.fetched_at DESC
LIMIT 8;