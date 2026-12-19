-- =====================================================
-- FloraGuard - Trigger
-- Sulama kaydı eklenince bitkinin son sulama tarihini günceller
-- =====================================================

CREATE OR REPLACE FUNCTION trg_update_last_watered()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE user_plants
    SET last_watered_at = GREATEST(COALESCE(last_watered_at, NEW.watered_at), NEW.watered_at)
    WHERE id = NEW.user_plant_id;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_watering_logs_after_insert ON watering_logs;

CREATE TRIGGER trg_watering_logs_after_insert
AFTER INSERT ON watering_logs
FOR EACH ROW
EXECUTE FUNCTION trg_update_last_watered();

CREATE OR REPLACE FUNCTION trg_generate_risk_alerts()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_count INTEGER := 0;
BEGIN
    CALL sp_generate_risk_alerts(NEW.id, v_count);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_weather_snapshots_after_insert ON weather_snapshots;
CREATE TRIGGER trg_weather_snapshots_after_insert
AFTER INSERT ON weather_snapshots
FOR EACH ROW
EXECUTE FUNCTION trg_generate_risk_alerts();

-- =====================================================
-- Sulama hatırlatması (M-01, M-02)
-- Bitki eklenince, sulanınca ya da sulama aralığı değişince bekleyen sulama
-- hatırlatmasını siler ve sıradaki tarih için yenisini yazar.
-- Sulama kaydı bu trigger'ı dolaylı çalıştırır:
-- watering_logs INSERT -> last_watered_at UPDATE -> hatırlatma yenilenir
-- =====================================================
CREATE OR REPLACE FUNCTION trg_refresh_watering_reminder()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_next DATE;
BEGIN
    DELETE FROM reminders
    WHERE user_plant_id = NEW.id
      AND reminder_type = 'watering'
      AND NOT is_sent;

    v_next := fn_next_watering_date(NEW.id);
    IF NEW.is_active AND v_next IS NOT NULL THEN
        INSERT INTO reminders (user_plant_id, reminder_type, remind_date, message)
        VALUES (NEW.id, 'watering', v_next,
                format('%s için sulama zamanı', COALESCE(NEW.nickname, 'Bitkin')))
        ON CONFLICT (user_plant_id, reminder_type, remind_date)
        DO UPDATE SET message = EXCLUDED.message, is_sent = FALSE;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_plants_refresh_reminder ON user_plants;
CREATE TRIGGER trg_user_plants_refresh_reminder
AFTER INSERT OR UPDATE OF species_id, last_watered_at, watering_interval_days, is_active, nickname ON user_plants
FOR EACH ROW
EXECUTE FUNCTION trg_refresh_watering_reminder();

-- Zaten kayıtlı bitkilerin hatırlatmalarını bir kez yeniler (değer değişmez, yalnızca trigger çalışır)
UPDATE user_plants SET last_watered_at = last_watered_at;
