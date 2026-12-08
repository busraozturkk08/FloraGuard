-- =====================================================
-- FloraGuard - Ek veri 2: tür toprak tipleri
-- tablolar.sql ve seed.sql sonrasında çalıştırın (tekrar çalıştırılabilir).
-- =====================================================
UPDATE species s
SET soil_type = v.soil
FROM (VALUES
  (1,'orchid_bark'),(2,'peaty'),(3,'peaty'),(4,'peaty'),(5,'sandy'),
  (6,'sandy'),(7,'peaty'),(8,'sandy'),(9,'well_drained'),(10,'peaty'),
  (11,'sandy'),(12,'sandy'),(13,'sandy'),(14,'sandy'),(15,'sandy'),
  (16,'sandy'),(17,'sandy'),(18,'sandy'),(19,'well_drained'),(20,'sandy'),
  (21,'loamy'),(22,'sandy'),(23,'well_drained'),(24,'peaty'),(25,'well_drained'),
  (26,'well_drained'),(27,'loamy'),(28,'loamy'),(29,'peaty'),(30,'well_drained'),
  (31,'loamy'),(32,'loamy'),(33,'loamy'),(34,'loamy'),(35,'loamy'),
  (36,'loamy'),(37,'well_drained'),(38,'loamy'),(39,'loamy'),(40,'loamy'),
  (41,'loamy'),(42,'well_drained'),(43,'sandy'),(44,'sandy'),(45,'loamy'),
  (46,'loamy'),(47,'sandy'),(48,'loamy'),(49,'sandy'),(50,'well_drained')
) AS v(id, soil)
WHERE s.id = v.id;