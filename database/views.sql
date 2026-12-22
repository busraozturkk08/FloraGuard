-- =====================================================
-- FloraGuard - View'lar (5 adet)
-- Tekrar çalıştırılabilir: CREATE OR REPLACE kullanıldı
-- =====================================================

-- 1) E-posta maskeli kullanıcı listesi (password_hash bilerek yok)
CREATE OR REPLACE VIEW v_users_masked AS
SELECT
    id,
    full_name,
    LEFT(email, 1) || '***' || SUBSTRING(email FROM POSITION('@' IN email)) AS email_masked,
    role,
    created_at
FROM users;

-- 2) Kullanıcı bitkilerinin ayrıntılı görünümü
CREATE OR REPLACE VIEW v_user_plants_detail AS
SELECT up.id AS user_plant_id,
       up.nickname,
       s.common_name AS species_name,
       COALESCE(up.watering_interval_days, s.watering_interval_days) AS watering_interval_days,
       s.habitat,
       l.name AS location_name,
       l.location_type,
       l.city,
       u.full_name AS owner_name,
       up.planted_at,
       up.last_watered_at,
       up.is_active,
       s.watering_interval_days AS species_watering_interval_days,
       up.photo_path,
       s.image_path AS species_image_path,
       s.image_credit AS species_image_credit,
       s.image_source_url AS species_image_source_url
FROM user_plants up
JOIN species s ON s.id = up.species_id
JOIN locations l ON l.id = up.location_id
JOIN users u ON u.id = l.user_id;

-- 3) Bitki başına sulama özeti (hiç sulanmamış bitkiler de görünür)
CREATE OR REPLACE VIEW v_watering_summary AS
SELECT
    up.id                       AS user_plant_id,
    up.nickname,
    COUNT(wl.id)                AS watering_count,
    COALESCE(SUM(wl.amount_ml), 0) AS total_amount_ml,
    MAX(wl.watered_at)          AS last_watering
FROM user_plants up
LEFT JOIN watering_logs wl ON wl.user_plant_id = up.id
GROUP BY up.id, up.nickname;

-- 4) Her şehrin en güncel hava kaydı
CREATE OR REPLACE VIEW v_latest_weather AS
SELECT DISTINCT ON (city)
    city,
    temperature_c,
    humidity,
    rain_mm,
    fetched_at
FROM weather_snapshots
ORDER BY city, fetched_at DESC;

-- 5) Tür - hastalık eşleşmeleri
CREATE OR REPLACE VIEW v_species_diseases AS
SELECT
    s.id          AS species_id,
    s.common_name AS species_name,
    d.id          AS disease_id,
    d.name        AS disease_name,
    d.risk_min_humidity,
    d.risk_max_humidity,
    d.risk_min_temp_c,
    d.risk_max_temp_c
FROM species_diseases sd
JOIN species  s ON s.id = sd.species_id
JOIN diseases d ON d.id = sd.disease_id;