-- =====================================================
-- FloraGuard - Perenual'dan gelen türler için "kontrol bekliyor" işareti
-- ZATEN KURULU veritabanında bir kez çalıştırın. Boş kurulumda gerekmez
-- (alan tablolar.sql içinde, düzeltilmiş örnek veri seed.sql içinde).
-- Tekrar çalıştırılabilir; hiçbir kaydı silmez.
--
-- Neden?
--  * T-03: Kullanıcı, listede olmayan türü Perenual'dan ekleyebiliyor. Gelen sulama ve
--    ışık değerleri yaklaşık olduğu için yöneticinin sonradan kontrol etmesi isteniyor (Y-01).
-- =====================================================

-- 1) Yeni alan. Elle girilen türler FALSE, Perenual'dan gelenler TRUE.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                   WHERE table_schema = 'public' AND table_name = 'species' AND column_name = 'needs_review') THEN
        ALTER TABLE species ADD COLUMN needs_review BOOLEAN NOT NULL DEFAULT FALSE;

        -- Bu alan yokken Perenual'dan eklenmiş türler de kontrol listesine girsin
        UPDATE species SET needs_review = TRUE
        WHERE care_notes LIKE 'Perenual''dan otomatik alındı%'
           OR care_notes LIKE 'Örnek (demo) veridir%';
    END IF;
END
$$;

-- 2) Perenual adlarının sonundaki * işaretini temizle
UPDATE species s SET common_name = RTRIM(s.common_name, '* ')
WHERE s.common_name LIKE '%*'
  AND NOT EXISTS (SELECT 1 FROM species x WHERE x.common_name = RTRIM(s.common_name, '* '));

-- 3) Örnek verideki karışmış türleri düzelt (yalnızca hâlâ yanlış olan örnek bitkiler)
UPDATE user_plants up SET species_id = dogru.id
FROM (VALUES
    ('ayse@example.com',   'Fesleğenim', 'Nane',     'Fesleğen'),
    ('zeynep@example.com', 'Nanem',      'Fesleğen', 'Nane'),
    ('ayse@example.com',   'Kekiğim',    'Biberiye', 'Kekik')
) AS v(email, nickname, yanlis_tur, dogru_tur)
JOIN users     u      ON u.email = v.email
JOIN locations l      ON l.user_id = u.id
JOIN species   yanlis ON yanlis.common_name = v.yanlis_tur
JOIN species   dogru  ON dogru.common_name  = v.dogru_tur
WHERE up.location_id = l.id
  AND up.nickname = v.nickname
  AND up.species_id = yanlis.id;
