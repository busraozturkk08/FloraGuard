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


INSERT INTO species
    (common_name, scientific_name, watering_interval_days, light_need, min_temp_c, care_notes, habitat)
VALUES
('Echeveria', 'Echeveria elegans', 14, 'high', 5, 'Rozet yapraklarına su değdirme, çürür. Bol güneş sever.', 'indoor'),
('Jade Bitkisi', 'Crassula ovata', 14, 'high', 7, 'Yaprakları buruşunca sula. Kışın sulamayı azalt.', 'indoor'),
('Haworthia', 'Haworthiopsis attenuata', 14, 'medium', 7, 'Direkt öğle güneşinde yanar. Az sulama yeterli.', 'indoor'),
('Sedum', 'Sedum morganianum', 14, 'high', 5, 'Yaprakları kolay dökülür, dokunmaktan kaçın.', 'both'),
('Ay Kaktüsü', 'Gymnocalycium mihanovichii', 21, 'high', 8, 'Aşılı bitkidir, kışın çok az su ister.', 'indoor'),
('Opuntia', 'Opuntia ficus-indica', 21, 'high', 0, 'Dışarıda yaşayabilir, don almayan yerde tut.', 'both'),
('Agave', 'Agave americana', 21, 'high', -5, 'Dışarıya dayanıklıdır, çok az su ister.', 'outdoor'),
('Lithops', 'Lithops', 28, 'high', 5, 'Yaşayan taş. Büyüme döneminde bile çok az sula.', 'indoor'),
('Dracaena', 'Dracaena marginata', 7, 'medium', 10, 'Florür ve klora hassastır, bekletilmiş su kullan.', 'indoor'),
('Kalanşo', 'Kalanchoe blossfeldiana', 10, 'high', 10, 'Az sulama, bol ışık ister. Kış başında çiçek açar.', 'indoor');



SELECT COUNT(*) FROM species;s

