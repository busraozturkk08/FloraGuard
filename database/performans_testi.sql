-- ============================================================
-- FloraGuard - Performans testi (index etkisi)
-- Amaç: ~480 bin satırlık sulama kaydında "bir bitkinin son 10 sulaması"
--       sorgusunun index öncesi ve sonrası süresini ölçmek.
-- Güvenlik: Gerçek watering_logs tablosuna dokunmaz. Ayrı bir test
--           tablosu (perf_watering_logs) oluşturur ve sonunda siler.
-- ============================================================

-- 1) Test tablosu
DROP TABLE IF EXISTS perf_watering_logs;
CREATE TABLE perf_watering_logs (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_plant_id  INT         NOT NULL,
    watered_at     TIMESTAMPTZ NOT NULL,
    amount_ml      INT         NOT NULL
);

-- 2) 480.000 satır üret: 200 farklı bitki, son 2 yıla dağılmış rastgele tarih
INSERT INTO perf_watering_logs (user_plant_id, watered_at, amount_ml)
SELECT (g % 200) + 1,
       now() - random() * INTERVAL '730 days',
       100 + (random() * 400)::INT
FROM generate_series(1, 480000) AS g;

ANALYZE perf_watering_logs;

SELECT COUNT(*) AS satir_sayisi FROM perf_watering_logs;

-- 3) ÖNCE: index yok
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM perf_watering_logs
WHERE user_plant_id = 2
ORDER BY watered_at DESC
LIMIT 10;

-- 4) Index'i oluştur
CREATE INDEX idx_perf_wl_plant_time
    ON perf_watering_logs (user_plant_id, watered_at DESC);

ANALYZE perf_watering_logs;

-- 5) SONRA: aynı sorgu, index var
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM perf_watering_logs
WHERE user_plant_id = 2
ORDER BY watered_at DESC
LIMIT 10;

-- 6) Temizlik
DROP TABLE perf_watering_logs;