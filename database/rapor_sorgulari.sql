-- =====================================================
-- FloraGuard - Rapor sorguları (sadece okur, veriyi değiştirmez)
-- Her sorgu ayrı çalıştırılır.
-- =====================================================

-- 1) Bugün (veya daha önce) sulanması gereken bitkiler
SELECT u.full_name                          AS sahibi,
       COALESCE(up.nickname, s.common_name) AS bitki,
       s.common_name                        AS tur,
       fn_next_watering_date(up.id)         AS sulama_tarihi,
       CURRENT_DATE - fn_next_watering_date(up.id) AS gecikme_gun
FROM user_plants up
JOIN species   s ON s.id = up.species_id
JOIN locations l ON l.id = up.location_id
JOIN users     u ON u.id = l.user_id
WHERE up.is_active
  AND fn_next_watering_date(up.id) <= CURRENT_DATE
ORDER BY gecikme_gun DESC, sahibi;

-- 2) En sık teşhis edilen hastalıklar
SELECT d.name AS hastalik,
       d.external_api_name AS ingilizce_adi,
       COUNT(*) AS teshis_sayisi
FROM diagnoses dg
JOIN diseases d ON d.id = dg.disease_id
WHERE dg.status = 'diagnosed'
GROUP BY d.name, d.external_api_name
ORDER BY teshis_sayisi DESC, hastalik;

-- 3) Kullanıcıların en çok eklediği bitki türleri
SELECT s.common_name AS tur,
       COUNT(*)      AS bitki_sayisi,
       s.habitat     AS ortam
FROM user_plants up
JOIN species s ON s.id = up.species_id
GROUP BY s.common_name, s.habitat
ORDER BY bitki_sayisi DESC, tur;

-- 4) Bir bitkinin birleşik bakım + teşhis geçmişi (aşağıdaki takma adı değiştirebilirsin)
SELECT olay, tarih, detay FROM (
    SELECT 'Sulama'       AS olay,
           wl.watered_at  AS tarih,
           COALESCE(wl.amount_ml::text || ' ml', 'miktar yok') AS detay,
           wl.user_plant_id
    FROM watering_logs wl
    UNION ALL
    SELECT 'Teşhis',
           dg.created_at,
           CASE dg.status
                WHEN 'diagnosed' THEN COALESCE(d.name, 'bilinmeyen hastalık')
                WHEN 'healthy'   THEN 'sağlıklı'
                ELSE 'tanınamadı'
           END,
           dg.user_plant_id
    FROM diagnoses dg
    LEFT JOIN diseases d ON d.id = dg.disease_id
) h
JOIN user_plants up ON up.id = h.user_plant_id
WHERE up.nickname = 'Salon Bitkim'
ORDER BY tarih DESC;

-- 5) Hiç sulama kaydı olmayan veya sulaması gecikmiş bitkiler
SELECT COALESCE(up.nickname, s.common_name) AS bitki,
       CASE WHEN NOT EXISTS (SELECT 1 FROM watering_logs wl WHERE wl.user_plant_id = up.id)
            THEN 'hiç sulanmamış' ELSE 'gecikmiş' END AS durum,
       fn_next_watering_date(up.id)                  AS sulama_tarihi,
       CURRENT_DATE - fn_next_watering_date(up.id)   AS gecikme_gun
FROM user_plants up
JOIN species s ON s.id = up.species_id
WHERE up.is_active
  AND (NOT EXISTS (SELECT 1 FROM watering_logs wl WHERE wl.user_plant_id = up.id)
       OR fn_next_watering_date(up.id) < CURRENT_DATE)
ORDER BY gecikme_gun DESC NULLS LAST;

-- 6) Kullanıcı başına bitki sayısı ve genel ortalamayla karşılaştırma
SELECT u.full_name AS kullanici,
       COUNT(up.id) AS bitki_sayisi,
       ROUND(AVG(COUNT(up.id)) OVER (), 2) AS genel_ortalama,
       COUNT(up.id) - ROUND(AVG(COUNT(up.id)) OVER (), 2) AS ortalamadan_fark
FROM users u
LEFT JOIN locations   l  ON l.user_id = u.id
LEFT JOIN user_plants up ON up.location_id = l.id
GROUP BY u.id, u.full_name
ORDER BY bitki_sayisi DESC, kullanici;