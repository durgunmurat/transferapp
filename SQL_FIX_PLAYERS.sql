-- ============================================================================
-- SUPABASE FIX: Players Tablosu Güncellemesi
-- Eğer "no rows returned" hatası alıyorsanız bu scripti çalıştırın
-- ============================================================================

-- Adım 1: Var olan verileri kontrol et
SELECT COUNT(*) FROM players;

-- Adım 2: Eğer boşsa (0 rows), bu INSERT komutunu çalıştır

INSERT INTO players (id, name, price, is_foreign, positions, rating) VALUES
('p1', 'T. Courtois', 60000000, true, ARRAY['GK'], 90),
('p2', 'A. Onana', 45000000, true, ARRAY['GK'], 84),
('p3', 'A. Günok', 8000000, false, ARRAY['GK'], 78),
('p4', 'L. Hernández', 55000000, true, ARRAY['LB', 'LWB'], 85),
('p5', 'T. Alexander-Arnold', 80000000, true, ARRAY['RB', 'RWB', 'CM'], 87),
('p6', 'M. Müldür', 15000000, false, ARRAY['RB', 'RWB'], 79),
('p7', 'F. Kadioglu', 30000000, false, ARRAY['LB', 'LWB', 'LM'], 82),
('p8', 'R. Dias', 70000000, true, ARRAY['CB'], 88),
('p9', 'M. Demiral', 30000000, false, ARRAY['CB'], 82),
('p10', 'W. Saliba', 75000000, true, ARRAY['CB'], 87),
('p11', 'K. Ayhan', 12000000, false, ARRAY['CB'], 80),
('p12', 'H. Çalhanoğlu', 45000000, false, ARRAY['CDM', 'CM'], 84),
('p13', 'F. de Jong', 80000000, true, ARRAY['CDM', 'CM'], 87),
('p14', 'J. Bellingham', 150000000, true, ARRAY['CM', 'CAM'], 90),
('p15', 'İ. Yüksek', 9000000, false, ARRAY['CDM', 'CM'], 76),
('p16', 'K. Mbappé', 180000000, true, ARRAY['LW', 'ST'], 91),
('p17', 'S. Akturkoglu', 25000000, false, ARRAY['LW', 'RW'], 80),
('p18', 'B. Saka', 120000000, true, ARRAY['RW', 'RM', 'LW'], 88),
('p19', 'Y. Yazici', 20000000, false, ARRAY['RM', 'LM', 'CAM'], 79),
('p20', 'A. Güler', 40000000, true, ARRAY['CAM', 'LW'], 82),
('p21', 'M. Özil', 10000000, false, ARRAY['CAM'], 75),
('p22', 'V. Osimhen', 100000000, true, ARRAY['ST'], 88),
('p23', 'H. Kane', 90000000, true, ARRAY['ST'], 90),
('p24', 'B. Yilmaz', 5000000, false, ARRAY['ST'], 74),
('p25', 'M. Rashford', 60000000, true, ARRAY['ST', 'LW'], 84),
('p26', 'S. Szymanski', 22000000, true, ARRAY['CAM', 'CM', 'ST'], 81);

-- Adım 3: Kontrol et - 26 satır görmeli
SELECT COUNT(*) FROM players;
SELECT * FROM players LIMIT 5;

-- Adım 4: Başarılı ise, Supabase'de Table Editor açarak
-- "players" tablosuna tıkla → 26 satır görmeli
