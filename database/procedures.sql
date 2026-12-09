-- =====================================================
-- FloraGuard - Stored Procedure'ler (2 adet)
-- Tekrar çalıştırılabilir: CREATE OR REPLACE kullanıldı
-- =====================================================

-- 1) Yeni bitki ekle (alan - tür uyumunu kontrol eder)
CREATE OR REPLACE PROCEDURE sp_add_user_plant(
    p_location_id INTEGER,
    p_species_id  INTEGER,
    p_nickname    VARCHAR,
    p_planted_at  DATE DEFAULT CURRENT_DATE,
    INOUT p_new_id INTEGER DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_location_type VARCHAR;
    v_habitat       VARCHAR;
BEGIN
    SELECT location_type INTO v_location_type
    FROM locations WHERE id = p_location_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Alan bulunamadı (id=%)', p_location_id;
    END IF;

    SELECT habitat INTO v_habitat
    FROM species WHERE id = p_species_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Tür bulunamadı (id=%)', p_species_id;
    END IF;

    IF v_habitat = 'indoor' AND v_location_type = 'outdoor' THEN
        RAISE EXCEPTION 'Bu tür sadece iç mekânda yetişir, dış mekân alanına eklenemez';
    END IF;
    IF v_habitat = 'outdoor' AND v_location_type = 'indoor' THEN
        RAISE EXCEPTION 'Bu tür sadece dış mekânda yetişir, iç mekân alanına eklenemez';
    END IF;

    INSERT INTO user_plants (location_id, species_id, nickname, planted_at)
    VALUES (p_location_id, p_species_id, p_nickname, p_planted_at)
    RETURNING id INTO p_new_id;
END;
$$;

-- 2) Sulama kaydı ekle (last_watered_at'i trigger günceller)
CREATE OR REPLACE PROCEDURE sp_log_watering(
    p_user_plant_id INTEGER,
    p_amount_ml     INTEGER,
    p_note          TEXT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_active BOOLEAN;
BEGIN
    SELECT is_active INTO v_active
    FROM user_plants WHERE id = p_user_plant_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Bitki bulunamadı (id=%)', p_user_plant_id;
    END IF;
    IF NOT v_active THEN
        RAISE EXCEPTION 'Bu bitki aktif değil, sulama kaydı eklenemez';
    END IF;

    INSERT INTO watering_logs (user_plant_id, watered_at, amount_ml, note)
    VALUES (p_user_plant_id, NOW(), p_amount_ml, p_note);
END;
$$;

CREATE OR REPLACE PROCEDURE sp_generate_risk_alerts(
    p_weather_snapshot_id INTEGER,
    INOUT p_created_count INTEGER DEFAULT 0
)
LANGUAGE plpgsql
AS $$
DECLARE
    w weather_snapshots%ROWTYPE;
BEGIN
    SELECT * INTO w FROM weather_snapshots WHERE id = p_weather_snapshot_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Hava durumu kaydı bulunamadı: %', p_weather_snapshot_id;
    END IF;

    -- Hastalık risk uyarıları (dış mekân + aynı şehir + yatkın hastalık + eşik)
    INSERT INTO risk_alerts (user_plant_id, disease_id, weather_snapshot_id, message, is_read)
    SELECT up.id, d.id, w.id,
           format('%s için %s riski: nem %%%s, sıcaklık %s°C',
                  COALESCE(up.nickname, 'Bitkin'), d.name, w.humidity, w.temperature_c),
           FALSE
    FROM user_plants up
    JOIN locations l         ON l.id = up.location_id
                            AND l.location_type = 'outdoor'
                            AND l.city = w.city
    JOIN species_diseases sd ON sd.species_id = up.species_id
    JOIN diseases d          ON d.id = sd.disease_id
    WHERE up.is_active
      AND fn_disease_risk(d.id, w.temperature_c, w.humidity)
      AND NOT EXISTS (
            SELECT 1 FROM risk_alerts ra
            WHERE ra.user_plant_id = up.id
              AND ra.disease_id = d.id
              AND ra.created_at::date = CURRENT_DATE
      );

    GET DIAGNOSTICS p_created_count = ROW_COUNT;

    -- Hava durumuna göre sulama hatırlatması (sıcak ve yağışsız)
    IF w.rain_mm = 0 AND w.temperature_c >= 30 THEN
        INSERT INTO reminders (user_plant_id, reminder_type, remind_date, message)
        SELECT up.id, 'weather_watering', CURRENT_DATE,
               format('%s: hava %s°C ve yağış yok, sulamayı unutma',
                      COALESCE(up.nickname, 'Bitkin'), w.temperature_c)
        FROM user_plants up
        JOIN locations l ON l.id = up.location_id
                        AND l.location_type = 'outdoor'
                        AND l.city = w.city
        WHERE up.is_active
        ON CONFLICT DO NOTHING;
    END IF;
END;
$$;