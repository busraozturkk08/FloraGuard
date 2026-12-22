-- =====================================================
-- FloraGuard - Bitki fotoğrafları (B-05) ve tür resimleri
-- Hem yeni kurulumda (en son) hem de kurulu veritabanında bir kez çalıştırın.
-- Tekrar çalıştırılabilir; hiçbir kaydı silmez, var olan resmi değiştirmez.
--
-- Ekranda gösterim sırası: kullanıcının fotoğrafı -> türün resmi -> yaprak simgesi
-- =====================================================

-- 1) Yeni alanlar (hepsi boş kalabilir). Veritabanında resmin kendisi değil, dosya yolu tutulur.
ALTER TABLE species     ADD COLUMN IF NOT EXISTS image_path       VARCHAR(255);
ALTER TABLE species     ADD COLUMN IF NOT EXISTS image_credit     VARCHAR(255); -- yazar ve lisans
ALTER TABLE species     ADD COLUMN IF NOT EXISTS image_source_url VARCHAR(500); -- kaynak ya da lisans sayfası
ALTER TABLE user_plants ADD COLUMN IF NOT EXISTS photo_path       VARCHAR(255);

-- 2) Bitki görünümü yeni alanları da döndürsün (views.sql ile aynı tanım)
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

-- 3) Hazır türlerin resimleri (dosyalar: backend/species-images, kaynaklar: KAYNAKLAR.md)
UPDATE species s
SET image_path = v.image_path, image_credit = v.image_credit, image_source_url = v.image_source_url
FROM (VALUES
    ('Phalaenopsis', 'species-images/phalaenopsis.jpg', 'Wikimedia Commons · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Phalaenopsis_philippinensis_NationalOrchidGarden-Singapore.jpg'),
    ('Monstera deliciosa', 'species-images/monstera-deliciosa.jpg', 'Wikimedia Commons · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Monstera_deliciosa2.jpg'),
    ('Ficus benjamina', 'species-images/ficus-benjamina.jpg', 'Forest and Kim Starr · CC BY 3.0 US', 'https://commons.wikimedia.org/wiki/File:Starr-080608-7576-Ficus_benjamina-habit_with_Laysan_albatross-Gym_Sand_Island-Midway_Atoll_(24823189861).jpg'),
    ('Spathiphyllum', 'species-images/spathiphyllum.jpg', 'JJ Harrison · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Spathiphyllum_cochlearispathum_RTBG.jpg'),
    ('Aloe vera', 'species-images/aloe-vera.jpg', 'MidgleyDJ (kolaj) · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Aloe_vera_flower_inset.png'),
    ('Cactaceae', 'species-images/cactaceae.jpg', 'G. Mütrel, Brockhaus · kamu malı', 'https://commons.wikimedia.org/wiki/File:Various_Cactaceae.jpg'),
    ('Epipremnum aureum', 'species-images/epipremnum-aureum.jpg', 'Mokkie · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Money_Plant_(Epipremnum_aureum)_4.jpg'),
    ('Sansevieria trifasciata', 'species-images/sansevieria-trifasciata.jpg', 'Mokkie · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Snake_Plant_(Sansevieria_trifasciata_%27Laurentii%27).jpg'),
    ('Zamioculcas zamiifolia', 'species-images/zamioculcas-zamiifolia.jpg', 'WeFt · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Zamioculcas_zamiifolia_1.jpg'),
    ('Ficus elastica', 'species-images/ficus-elastica.jpg', 'B.navez · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Ficus_elastica_leaves_02.JPG'),
    ('Echeveria elegans', 'species-images/echeveria-elegans.jpg', 'EriaWei · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Echeveria_elegans_-_1.png'),
    ('Crassula ovata', 'species-images/crassula-ovata.jpg', 'sannse · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Crassula_ovata_700.jpg'),
    ('Haworthiopsis attenuata', 'species-images/haworthiopsis-attenuata.jpg', 'stephen boisvert · CC BY 2.0', 'https://commons.wikimedia.org/wiki/File:Winterbourne_-_Haworthia_attenuata_(6120983526).jpg'),
    ('Sedum morganianum', 'species-images/sedum-morganianum.jpg', 'Morningdew51 · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Donkey%27s_tail_in_bloom_March_06.jpg'),
    ('Gymnocalycium mihanovichii', 'species-images/gymnocalycium-mihanovichii.jpg', 'Petar43 · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Gymnocalycium_mihanovichii_16.JPG'),
    ('Opuntia ficus-indica', 'species-images/opuntia-ficus-indica.jpg', 'YG01 · CC BY 4.0', 'https://commons.wikimedia.org/wiki/File:Dikenli_%C4%B0ncir_(Opuntia_ficus-indica)_Gaziantep_Turkey.IMG_1104.jpg'),
    ('Agave americana', 'species-images/agave-americana.jpg', 'Alvesgaspar · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Agave_July_2011-1.jpg'),
    ('Lithops', 'species-images/lithops.jpg', 'yellowcloud · CC BY 2.0', 'https://commons.wikimedia.org/wiki/File:Lithops_2.jpg'),
    ('Dracaena marginata', 'species-images/dracaena-marginata.jpg', 'B.navez · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Dracaena_reflexa.JPG'),
    ('Kalanchoe blossfeldiana', 'species-images/kalanchoe-blossfeldiana.jpg', 'বাক্যবাগীশ · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Kalanchoe_blossfeldiana_3.jpg'),
    ('Rosa', 'species-images/rosa.jpg', 'Stan Shebs · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Rosa_rubiginosa_1.jpg'),
    ('Lavandula angustifolia', 'species-images/lavandula-angustifolia.jpg', 'Franz Eugen Köhler · kamu malı', 'https://commons.wikimedia.org/wiki/File:Lavandula_angustifolia_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-087.jpg'),
    ('Bougainvillea glabra', 'species-images/bougainvillea-glabra.jpg', 'Zbigniew Niepokój · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Bugenwilla.D%C5%82ugo_kwitnaca_roslina.jpg'),
    ('Hydrangea macrophylla', 'species-images/hydrangea-macrophylla.jpg', 'belvedere04 · CC BY 4.0', 'https://commons.wikimedia.org/wiki/File:(Natural)_Hydrangea_macrophylla,_Iwafune,_Isumi,_Chiba,_Japan_2.jpg'),
    ('Petunia hybrida', 'species-images/petunia-hybrida.jpg', 'Gabriel Collares · CC BY 4.0', 'https://commons.wikimedia.org/wiki/File:Pet%C3%BAnia_(do_tupi_petyma,_%27tabaco%27).jpg'),
    ('Pelargonium hortorum', 'species-images/pelargonium-hortorum.jpg', 'Wikimedia Commons · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Pelargonium_flower.jpg'),
    ('Chrysanthemum morifolium', 'species-images/chrysanthemum-morifolium.jpg', 'Aruna · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Chrysanthemum.JPG'),
    ('Tulipa gesneriana', 'species-images/tulipa-gesneriana.jpg', 'Dina L · CC0', 'https://commons.wikimedia.org/wiki/File:%D7%A6%D7%91%D7%A2%D7%95%D7%A0%D7%99%D7%9D.JPG'),
    ('Viola odorata', 'species-images/viola-odorata.jpg', 'Fritz Geller-Grimm · CC BY-SA 2.5', 'https://commons.wikimedia.org/wiki/File:Viola_odorata_fg01.JPG'),
    ('Jasminum officinale', 'species-images/jasminum-officinale.jpg', 'Botanical Magazine · kamu malı', 'https://commons.wikimedia.org/wiki/File:Jasminum_officinale_-_Bot._Mag._31,_1787.jpg'),
    ('Solanum lycopersicum', 'species-images/solanum-lycopersicum.jpg', 'Softeis · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Tomato_je.jpg'),
    ('Capsicum annuum', 'species-images/capsicum-annuum.jpg', 'Kham Tran · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Green-Yellow-Red-Pepper-2009.jpg'),
    ('Cucumis sativus', 'species-images/cucumis-sativus.jpg', 'Stephen Ausmus, USDA ARS · kamu malı', 'https://commons.wikimedia.org/wiki/File:ARS_cucumber.jpg'),
    ('Solanum melongena', 'species-images/solanum-melongena.jpg', 'Joydeep · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Solanum_melongena_24_08_2012_(1).JPG'),
    ('Lactuca sativa', 'species-images/lactuca-sativa.jpg', 'Geographer · CC BY 1.0', 'https://commons.wikimedia.org/wiki/File:Iceberg_lettuce_in_SB.jpg'),
    ('Fragaria ananassa', 'species-images/fragaria-ananassa.jpg', 'Ivar Leidus · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Garden_strawberry_(Fragaria_%C3%97_ananassa)_single2.jpg'),
    ('Citrus limon', 'species-images/citrus-limon.jpg', 'Elena Chochkova · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:P1030323.JPG'),
    ('Cucurbita pepo', 'species-images/cucurbita-pepo.jpg', 'Evan-Amos · kamu malı', 'https://commons.wikimedia.org/wiki/File:CSA-Striped-Zucchini.jpg'),
    ('Raphanus sativus', 'species-images/raphanus-sativus.jpg', 'Jengod · kamu malı', 'https://commons.wikimedia.org/wiki/File:Radish_3371103037_4ab07db0bf_o.jpg'),
    ('Phaseolus vulgaris', 'species-images/phaseolus-vulgaris.jpg', 'Rasbak · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Snijboon_peulen_Phaseolus_vulgaris.jpg'),
    ('Mentha spicata', 'species-images/mentha-spicata.jpg', 'Simon Eugster · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Minze.jpg'),
    ('Ocimum basilicum', 'species-images/ocimum-basilicum.jpg', 'David J. Stang · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Ocimum_basilicum_8zz.jpg'),
    ('Salvia rosmarinus', 'species-images/salvia-rosmarinus.jpg', 'Margalob · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Rosemary_in_bloom.JPG'),
    ('Thymus vulgaris', 'species-images/thymus-vulgaris.jpg', 'Henry Brisse · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Thymus_vulgaris1.JPG'),
    ('Petroselinum crispum', 'species-images/petroselinum-crispum.jpg', 'Jonathunder · GFDL 1.2', 'https://commons.wikimedia.org/wiki/File:Petroselinum.jpg'),
    ('Anethum graveolens', 'species-images/anethum-graveolens.jpg', 'Otto Wilhelm Thomé · kamu malı', 'https://commons.wikimedia.org/wiki/File:Illustration_Anethum_graveolens_clean.jpg'),
    ('Salvia officinalis', 'species-images/salvia-officinalis.jpg', 'Didier Descouens · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:(MHNT)_Salvia_officinalis_flowers.jpg'),
    ('Melissa officinalis', 'species-images/melissa-officinalis.jpg', 'Amitchell125 · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Lemon_balm_plant.jpg'),
    ('Aloe arborescens', 'species-images/aloe-arborescens.jpg', 'Andrew massyn · kamu malı', 'https://commons.wikimedia.org/wiki/File:Aloe_arborescens_Compton.JPG'),
    ('Olea europaea', 'species-images/olea-europaea.jpg', 'Nickfraser · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Olivesfromjordan.jpg')
) AS v(scientific_name, image_path, image_credit, image_source_url)
WHERE s.scientific_name = v.scientific_name
  AND s.image_path IS NULL;
