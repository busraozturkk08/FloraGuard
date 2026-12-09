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