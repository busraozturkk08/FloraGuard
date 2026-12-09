-- =====================================================
-- FloraGuard - Roller, yetkilendirme ve maskeleme
-- Tekrar çalıştırılabilir.
-- NOT: Bu dosyada şifre YOK. Giriş yapacak kullanıcıyı
-- kendi bilgisayarında kendi şifrenle oluştur (en altta örnek).
-- =====================================================

-- 1) Roller (yoksa oluştur)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'floraguard_admin') THEN
        CREATE ROLE floraguard_admin NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'floraguard_app') THEN
        CREATE ROLE floraguard_app NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'floraguard_readonly') THEN
        CREATE ROLE floraguard_readonly NOLOGIN;
    END IF;
END
$$;

-- 2) Varsayılan herkese açık yetkileri kaldır
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE EXECUTE ON ALL ROUTINES IN SCHEMA public FROM PUBLIC;

-- 3) Şemayı kullanma yetkisi
GRANT USAGE ON SCHEMA public TO floraguard_admin, floraguard_app, floraguard_readonly;

-- 4) Admin: her şey
GRANT ALL ON ALL TABLES    IN SCHEMA public TO floraguard_admin;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO floraguard_admin;
GRANT EXECUTE ON ALL ROUTINES IN SCHEMA public TO floraguard_admin;

-- 5) Uygulama (backend): veri işlemleri + procedure/fonksiyon çağırma
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO floraguard_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO floraguard_app;
GRANT EXECUTE ON ALL ROUTINES IN SCHEMA public TO floraguard_app;

-- 6) Salt okunur: tablolar okunur, users tablosu YASAK (maskeli view kullanır)
GRANT SELECT ON ALL TABLES IN SCHEMA public TO floraguard_readonly;
REVOKE ALL ON users FROM floraguard_readonly;
GRANT SELECT ON v_users_masked TO floraguard_readonly;
GRANT EXECUTE ON FUNCTION fn_next_watering_date(INTEGER) TO floraguard_readonly;
GRANT EXECUTE ON FUNCTION fn_disease_risk(INTEGER, NUMERIC, NUMERIC) TO floraguard_readonly;

-- 7) (İSTEĞE BAĞLI) Backend'in bağlanacağı kullanıcı - kendi şifreni yaz,
--    bu satırı şifreyle birlikte repoya COMMIT ETME:
-- CREATE ROLE floraguard_backend LOGIN PASSWORD 'BURAYA_KENDI_SIFREN' IN ROLE floraguard_app;
GRANT SELECT ON symptoms, disease_symptoms TO floraguard_app, floraguard_readonly;
GRANT ALL ON symptoms, disease_symptoms TO floraguard_admin;
GRANT ALL ON SEQUENCE symptoms_id_seq TO floraguard_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON reminders TO floraguard_app;
GRANT USAGE ON SEQUENCE reminders_id_seq TO floraguard_app;
GRANT SELECT ON reminders TO floraguard_readonly;
GRANT ALL ON reminders TO floraguard_admin;
GRANT ALL ON SEQUENCE reminders_id_seq TO floraguard_admin;

GRANT SELECT, INSERT, UPDATE, DELETE ON api_keys TO floraguard_app;
GRANT USAGE ON SEQUENCE api_keys_id_seq TO floraguard_app;
GRANT ALL ON api_keys TO floraguard_admin;
GRANT ALL ON SEQUENCE api_keys_id_seq TO floraguard_admin;
GRANT EXECUTE ON FUNCTION fn_validate_api_key(TEXT) TO floraguard_app;
REVOKE ALL ON api_keys FROM floraguard_readonly;

GRANT EXECUTE ON PROCEDURE sp_generate_risk_alerts(INTEGER, INTEGER) TO floraguard_app, floraguard_admin;
GRANT INSERT ON risk_alerts TO floraguard_app;
GRANT USAGE ON SEQUENCE risk_alerts_id_seq TO floraguard_app;