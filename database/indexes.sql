-- =====================================================
-- FloraGuard - Index'ler
-- PostgreSQL, FK sütunlarına otomatik index koymaz; JOIN ve
-- filtre sorgularında sık kullanılan sütunlara biz ekliyoruz.
-- =====================================================

-- Bir bitkinin sulama geçmişi (en yeniden eskiye)
CREATE INDEX IF NOT EXISTS idx_watering_logs_plant_date
    ON watering_logs (user_plant_id, watered_at DESC);

-- Kullanıcının alanları ve alanın bitkileri (JOIN'ler için)
CREATE INDEX IF NOT EXISTS idx_locations_user       ON locations (user_id);
CREATE INDEX IF NOT EXISTS idx_user_plants_location ON user_plants (location_id);
CREATE INDEX IF NOT EXISTS idx_user_plants_species  ON user_plants (species_id);

-- Şehre göre en güncel hava kaydı
CREATE INDEX IF NOT EXISTS idx_weather_city_fetched
    ON weather_snapshots (city, fetched_at DESC);

-- Bitkinin teşhis ve uyarı geçmişi
CREATE INDEX IF NOT EXISTS idx_diagnoses_user_plant   ON diagnoses (user_plant_id);
CREATE INDEX IF NOT EXISTS idx_risk_alerts_user_plant ON risk_alerts (user_plant_id, is_read);

-- Teşhis, tanıma ve uyarı tablolarındaki FK sütunları
CREATE INDEX IF NOT EXISTS idx_plant_identifications_user    ON plant_identifications (user_id);
CREATE INDEX IF NOT EXISTS idx_plant_identifications_species ON plant_identifications (species_id);
CREATE INDEX IF NOT EXISTS idx_diagnoses_disease             ON diagnoses (disease_id);
CREATE INDEX IF NOT EXISTS idx_risk_alerts_disease           ON risk_alerts (disease_id);
CREATE INDEX IF NOT EXISTS idx_disease_symptoms_symptom ON disease_symptoms (symptom_id);

CREATE INDEX IF NOT EXISTS idx_reminders_pending
    ON reminders (remind_date) WHERE is_sent = FALSE;

CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys (user_id);

-- Son sulama tarihi (bugün sulanacaklar ve geciken bitkiler sorguları)
CREATE INDEX IF NOT EXISTS idx_user_plants_last_watered ON user_plants (last_watered_at);
