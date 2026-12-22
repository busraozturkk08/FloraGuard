const express = require('express');
const path = require('path');
const cors = require('cors');
require('dotenv').config();
const pool = require('./config/db');
const speciesRoutes = require('./routes/speciesRoutes');
const userPlantRoutes = require('./routes/userPlantRoutes');
const riskAlertRoutes = require('./routes/riskAlertRoutes');
const wateringLogRoutes = require('./routes/wateringLogRoutes');
const locationRoutes = require('./routes/locationRoutes');
const diseaseRoutes = require('./routes/diseaseRoutes');
const weatherSnapshotRoutes = require('./routes/weatherSnapshotRoutes');
const diagnosisRoutes = require('./routes/diagnosisRoutes');
const plantIdentificationRoutes = require('./routes/plantIdentificationRoutes');
const speciesDiseaseRoutes = require('./routes/speciesDiseaseRoutes');
const diseaseSymptomRoutes = require('./routes/diseaseSymptomRoutes');
const userRoutes = require('./routes/userRoutes');
const weatherForecastRoutes = require('./routes/weatherForecastRoutes');
const symptomDiagnosisRoutes = require('./routes/symptomDiagnosisRoutes');
const riskCheckRoutes = require('./routes/riskCheckRoutes');
const weatherForecastService = require('./services/weatherForecastService');
const dailyPlanRoutes = require('./routes/dailyPlanRoutes');
const reminderRoutes = require('./routes/reminderRoutes');
const apiKeyRoutes = require('./routes/apiKeyRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.use(cors());
// Fotoğraf alan uçlar büyük gövde (base64 görsel) kabul eder; diğer tüm uçlar varsayılan 100 KB sınırında kalır.
const photoJson = express.json({ limit: '8mb' });
app.use('/api/diagnoses', photoJson);
app.use('/api/identifications', photoJson);
app.use('/api/plants/:id/photo', photoJson);
app.use(express.json());
// Kaydedilen fotoğraflar (dosya adları rastgele UUID; tahmin edilemez)
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { fallthrough: false }));
// Hazır türlerin resimleri (repoda durur; kaynak ve lisanslar: species-images/KAYNAKLAR.md)
app.use('/species-images', express.static(path.join(__dirname, 'species-images'), { fallthrough: false }));

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: process.env.DB_NAME || 'floraguard' });
  } catch (err) {
    console.error('Veritabanı sağlık kontrolü hatası:', err);
    res.status(500).json({ status: 'error', message: 'Veritabanına bağlanılamadı.' });
  }
});

app.use('/api/species', speciesRoutes);
app.use('/api/plants', userPlantRoutes);
app.use('/api/alerts', riskAlertRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/watering-logs', wateringLogRoutes);
app.use('/api/diseases', diseaseRoutes);
app.use('/api/weather', weatherForecastRoutes); // Hava Servisi (Open-Meteo)
app.use('/api/weather', weatherSnapshotRoutes);
app.use('/api/diagnoses', diagnosisRoutes);
app.use('/api/identifications', plantIdentificationRoutes);
app.use('/api/species-diseases', speciesDiseaseRoutes);
app.use('/api/disease-symptoms', diseaseSymptomRoutes);
app.use('/api/users', userRoutes);
app.use('/api/symptom-diagnosis', symptomDiagnosisRoutes); // Teşhis Servisi (SOAP)
app.use('/api/risk', riskCheckRoutes); // Risk Servisi (gRPC)
app.use('/api/daily-plan', dailyPlanRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/api-keys', apiKeyRoutes);

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor`);
  weatherForecastService.startAutoRefresh();
});
