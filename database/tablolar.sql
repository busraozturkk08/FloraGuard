-- ============================================
-- FloraGuard tablolar.sql
-- Sadece boş veritabanında çalıştır (DROP içerir)
-- ============================================

-- Temizlik (sadece geliştirme aşamasında)
DROP TABLE IF EXISTS api_keys, reminders, disease_symptoms, symptoms,
                     risk_alerts, diagnoses, weather_snapshots,
                     watering_logs, plant_identifications, user_plants,
                     species_diseases, diseases, locations, species, users CASCADE;

-- ===== 1. users =====
CREATE TABLE users (
    id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'user'
                  CHECK (role IN ('user', 'admin')),
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- ===== 2. locations =====
CREATE TABLE locations (
    id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id       INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name          VARCHAR(100) NOT NULL,
    location_type VARCHAR(10)  NOT NULL
                  CHECK (location_type IN ('indoor', 'outdoor')),
    city          VARCHAR(100) NOT NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- ===== 3. species =====
CREATE TABLE species (
    id                     INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    common_name            VARCHAR(100) NOT NULL UNIQUE,
    scientific_name        VARCHAR(150) UNIQUE,
    watering_interval_days INT NOT NULL CHECK (watering_interval_days > 0),
    light_need             VARCHAR(10) NOT NULL
                           CHECK (light_need IN ('low', 'medium', 'high')),
    min_temp_c             INT,
    care_notes             TEXT,
    soil_type              VARCHAR(15)
                           CHECK (soil_type IN ('sandy', 'loamy', 'peaty', 'well_drained', 'orchid_bark')),
    habitat                VARCHAR(10) NOT NULL DEFAULT 'indoor'
                           CHECK (habitat IN ('indoor', 'outdoor', 'both')),
    needs_review           BOOLEAN NOT NULL DEFAULT FALSE, -- Perenual'dan geldi, yönetici henüz kontrol etmedi
    image_path             VARCHAR(255), -- tür resminin dosya yolu
    image_credit           VARCHAR(255), -- resmin yazarı ve lisansı
    image_source_url       VARCHAR(500)  -- resmin kaynak ya da lisans sayfası
);

-- ===== 4. user_plants =====
CREATE TABLE user_plants (
    id                     INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    location_id            INT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    species_id             INT NOT NULL REFERENCES species(id) ON DELETE RESTRICT,
    nickname               VARCHAR(100),
    planted_at             DATE,
    last_watered_at        TIMESTAMP,
    watering_interval_days INT
                           CHECK (watering_interval_days IS NULL OR watering_interval_days > 0),
    is_active              BOOLEAN NOT NULL DEFAULT TRUE,
    photo_path             VARCHAR(255), -- kullanıcının yüklediği fotoğraf (B-05)
    created_at             TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ===== 5. watering_logs =====
CREATE TABLE watering_logs (
    id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_plant_id INT NOT NULL REFERENCES user_plants(id) ON DELETE CASCADE,
    watered_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    amount_ml     INT CHECK (amount_ml > 0),
    note          VARCHAR(255)
);

-- ===== 6. diseases =====
CREATE TABLE diseases (
    id                INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name              VARCHAR(100) NOT NULL UNIQUE,
    external_api_name VARCHAR(100),
    symptoms          TEXT NOT NULL,
    treatment         TEXT NOT NULL,
    risk_min_humidity INT CHECK (risk_min_humidity BETWEEN 0 AND 100),
    risk_max_humidity INT CHECK (risk_max_humidity BETWEEN 0 AND 100),
    risk_min_temp_c   INT,
    risk_max_temp_c   INT,
    CONSTRAINT diseases_temp_range_check
        CHECK (risk_max_temp_c IS NULL OR risk_min_temp_c IS NULL
               OR risk_max_temp_c >= risk_min_temp_c),
    CONSTRAINT diseases_humidity_range_check
        CHECK (risk_min_humidity IS NULL OR risk_max_humidity IS NULL
               OR risk_max_humidity >= risk_min_humidity)
);

-- ===== 7. species_diseases (çoktan çoğa) =====
CREATE TABLE species_diseases (
    species_id INT NOT NULL REFERENCES species(id) ON DELETE CASCADE,
    disease_id INT NOT NULL REFERENCES diseases(id) ON DELETE CASCADE,
    PRIMARY KEY (species_id, disease_id)
);

-- ===== 8. plant_identifications =====
CREATE TABLE plant_identifications (
    id             INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    species_id     INT REFERENCES species(id) ON DELETE SET NULL,
    image_path     VARCHAR(255) NOT NULL,
    llm_raw_result JSONB,
    confidence     NUMERIC(4,3) CHECK (confidence BETWEEN 0 AND 1),
    status         VARCHAR(15) NOT NULL DEFAULT 'identified'
                   CHECK (status IN ('identified', 'not_recognized')),
    created_at     TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ===== 9. diagnoses =====
CREATE TABLE diagnoses (
    id             INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_plant_id  INT NOT NULL REFERENCES user_plants(id) ON DELETE CASCADE,
    disease_id     INT REFERENCES diseases(id) ON DELETE SET NULL,
    image_path     VARCHAR(255),
    llm_raw_result JSONB,
    confidence     NUMERIC(4,3) CHECK (confidence BETWEEN 0 AND 1),
    status         VARCHAR(15) NOT NULL DEFAULT 'diagnosed'
                   CHECK (status IN ('diagnosed', 'healthy', 'not_recognized')),
    source         VARCHAR(10) NOT NULL DEFAULT 'photo',
    created_at     TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT diagnoses_source_check
        CHECK (source IN ('photo', 'symptom')),
    CONSTRAINT diagnoses_photo_needs_image
        CHECK (source = 'symptom' OR image_path IS NOT NULL)
);

-- ===== 10. weather_snapshots =====
CREATE TABLE weather_snapshots (
    id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    city          VARCHAR(100) NOT NULL,
    temperature_c NUMERIC(4,1) NOT NULL,
    humidity      INT NOT NULL CHECK (humidity BETWEEN 0 AND 100),
    rain_mm       NUMERIC(5,1) NOT NULL DEFAULT 0 CHECK (rain_mm >= 0),
    fetched_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ===== 11. risk_alerts =====
CREATE TABLE risk_alerts (
    id                  INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_plant_id       INT NOT NULL REFERENCES user_plants(id) ON DELETE CASCADE,
    disease_id          INT NOT NULL REFERENCES diseases(id) ON DELETE CASCADE,
    weather_snapshot_id INT REFERENCES weather_snapshots(id) ON DELETE SET NULL,
    message             VARCHAR(255) NOT NULL,
    is_read             BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMP NOT NULL DEFAULT NOW()
);


-- ===== 12. symptoms =====
CREATE TABLE symptoms (
    id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        VARCHAR(150) NOT NULL UNIQUE,
    body_part   VARCHAR(15) NOT NULL
                CHECK (body_part IN ('leaf', 'stem', 'root', 'whole_plant'))
);

-- ===== 13. disease_symptoms (çoktan çoğa) =====
CREATE TABLE disease_symptoms (
    disease_id  INT NOT NULL REFERENCES diseases(id) ON DELETE CASCADE,
    symptom_id  INT NOT NULL REFERENCES symptoms(id) ON DELETE CASCADE,
    PRIMARY KEY (disease_id, symptom_id)
);


-- ===== 14. reminders =====
CREATE TABLE reminders (
    id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_plant_id INT NOT NULL REFERENCES user_plants(id) ON DELETE CASCADE,
    reminder_type VARCHAR(20) NOT NULL DEFAULT 'watering'
                  CHECK (reminder_type IN ('watering', 'weather_watering')),
    remind_date   DATE NOT NULL,
    message       VARCHAR(255) NOT NULL,
    is_sent       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT reminders_unique UNIQUE (user_plant_id, reminder_type, remind_date)
);

-- ===== 15. api_keys =====
CREATE TABLE api_keys (
    id           INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name         VARCHAR(100) NOT NULL,
    key_prefix   VARCHAR(12)  NOT NULL,
    key_hash     VARCHAR(64)  NOT NULL UNIQUE,
    is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMP    NOT NULL DEFAULT NOW(),
    last_used_at TIMESTAMP,
    expires_at   TIMESTAMP,
    CONSTRAINT api_keys_expiry_check
        CHECK (expires_at IS NULL OR expires_at > created_at)
);
