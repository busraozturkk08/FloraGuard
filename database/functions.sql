-- =====================================================
-- FloraGuard - Kullanıcı Tanımlı Fonksiyonlar (3 adet)
-- Tekrar çalıştırılabilir: CREATE OR REPLACE kullanıldı
-- =====================================================

-- 1) Bir bitkinin sonraki sulama tarihi
CREATE OR REPLACE FUNCTION fn_next_watering_date(p_user_plant_id INTEGER)
RETURNS DATE
LANGUAGE sql
STABLE
AS $$
    SELECT COALESCE(up.last_watered_at, up.planted_at)::date
           + COALESCE(up.watering_interval_days, s.watering_interval_days)
    FROM user_plants up
    JOIN species s ON s.id = up.species_id
    WHERE up.id = p_user_plant_id;
$$;

-- 2) Hava değerleri bir hastalık için riskli mi?
--    NULL sınır = o yönde sınır yok
CREATE OR REPLACE FUNCTION fn_disease_risk(
    p_disease_id INTEGER,
    p_temp       NUMERIC,
    p_humidity   NUMERIC
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
    SELECT
        (d.risk_min_humidity IS NULL OR p_humidity >= d.risk_min_humidity)
        AND (d.risk_max_humidity IS NULL OR p_humidity <= d.risk_max_humidity)
        AND (d.risk_min_temp_c   IS NULL OR p_temp     >= d.risk_min_temp_c)
        AND (d.risk_max_temp_c   IS NULL OR p_temp     <= d.risk_max_temp_c)
    FROM diseases d
    WHERE d.id = p_disease_id;
$$;

-- 3) Bir kullanıcının sulaması gelmiş (ya da geçmiş) bitkileri
CREATE OR REPLACE FUNCTION fn_plants_needing_water(p_user_id INTEGER)
RETURNS TABLE (user_plant_id INTEGER, nickname TEXT, next_watering DATE)
LANGUAGE sql
STABLE
AS $$
    SELECT up.id::INTEGER,
           up.nickname::TEXT,
           fn_next_watering_date(up.id)
    FROM user_plants up
    JOIN locations l ON l.id = up.location_id
    WHERE l.user_id = p_user_id
      AND up.is_active
      AND fn_next_watering_date(up.id) <= CURRENT_DATE
    ORDER BY fn_next_watering_date(up.id);
$$;

CREATE OR REPLACE FUNCTION fn_validate_api_key(p_key TEXT)
RETURNS INTEGER
LANGUAGE sql
STABLE
AS $$
    SELECT user_id
    FROM api_keys
    WHERE key_hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex')
      AND is_active
      AND (expires_at IS NULL OR expires_at > NOW());
$$;