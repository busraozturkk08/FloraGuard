INSERT INTO species
    (common_name, scientific_name, watering_interval_days, light_need, min_temp_c, care_notes, habitat)
VALUES
('Orkide', 'Phalaenopsis', 7, 'medium', 15, 'Dolaylı ışık sever. Kökleri çürümesin diye suyu bekletme.', 'indoor'),
('Monstera', 'Monstera deliciosa', 7, 'medium', 12, 'Üst toprak kuruyunca sula. Yapraklarını nemli bezle sil.', 'indoor'),
('Ficus', 'Ficus benjamina', 7, 'medium', 10, 'Yer değiştirmeyi sevmez, yaprak dökebilir.', 'indoor'),
('Barış Çiçeği', 'Spathiphyllum', 5, 'low', 12, 'Susayınca yaprakları sarkar. Az ışıkta da yaşar.', 'indoor'),
('Aloe Vera', 'Aloe vera', 14, 'high', 5, 'Fazla sudan çürür. Toprak tamamen kurusun.', 'indoor'),
('Kaktüs', 'Cactaceae', 21, 'high', 5, 'Kışın neredeyse hiç sulama.', 'indoor'),
('Pothos', 'Epipremnum aureum', 7, 'low', 12, 'Dayanıklıdır, az ışıkta da büyür.', 'indoor'),
('Yılan Bitkisi', 'Sansevieria trifasciata', 14, 'low', 10, 'Çok az sulama ister, ihmale dayanıklıdır.', 'indoor'),
('Zamioculcas', 'Zamioculcas zamiifolia', 14, 'low', 10, 'Kalın kökleri su depolar, az sula.', 'indoor'),
('Kauçuk Bitkisi', 'Ficus elastica', 7, 'medium', 10, 'Yapraklarını silerek parlak tut.', 'indoor');


SELECT id, common_name, watering_interval_days, habitat FROM species;