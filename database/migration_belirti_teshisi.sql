-- =====================================================
-- FloraGuard - Belirtiyle teşhis için diagnoses tablosu güncellemesi
-- Kurulum sırası: seed_ek2.sql'den SONRA çalıştırın.
-- Tekrar çalıştırılabilir (IF NOT EXISTS / DROP ... IF EXISTS).
--
-- Neden?
--  * D-01 / D-07: Belirtiyle teşhiste fotoğraf yoktur, ama image_path NOT NULL idi.
--  * Doküman 5.1: teşhis geçmişinde "kaynak (API veya belirti)" tutulmalı.
-- Kural: Fotoğraflı teşhiste image_path hâlâ zorunlu (CHECK ile korunuyor).
-- =====================================================

ALTER TABLE diagnoses
    ALTER COLUMN image_path DROP NOT NULL;

ALTER TABLE diagnoses
    ADD COLUMN IF NOT EXISTS source VARCHAR(10) NOT NULL DEFAULT 'photo';

ALTER TABLE diagnoses
    DROP CONSTRAINT IF EXISTS diagnoses_source_check;
ALTER TABLE diagnoses
    ADD CONSTRAINT diagnoses_source_check
    CHECK (source IN ('photo', 'symptom'));

ALTER TABLE diagnoses
    DROP CONSTRAINT IF EXISTS diagnoses_photo_needs_image;
ALTER TABLE diagnoses
    ADD CONSTRAINT diagnoses_photo_needs_image
    CHECK (source = 'symptom' OR image_path IS NOT NULL);
