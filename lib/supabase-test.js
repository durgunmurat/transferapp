// ============================================================================
// DEBUG: lib/supabase-test.js
// 
// Bu dosya Supabase bağlantısını test etmek için
// Terminal'de çalıştır: node lib/supabase-test.js
// ============================================================================

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

// .env.local dosyasını yükle
dotenv.config({ path: ".env.local" });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log("🔍 SUPABASE DEBUG TEST\n");
console.log("===============================================");

// 1. Environment variables kontrol
console.log("\n1️⃣  ENVIRONMENT VARIABLES");
console.log("-------------------------------------------");
if (!SUPABASE_URL) {
  console.log("❌ NEXT_PUBLIC_SUPABASE_URL: NOT SET");
} else {
  console.log("✅ NEXT_PUBLIC_SUPABASE_URL:", SUPABASE_URL);
}

if (!SUPABASE_ANON_KEY) {
  console.log("❌ NEXT_PUBLIC_SUPABASE_ANON_KEY: NOT SET");
} else {
  console.log("✅ NEXT_PUBLIC_SUPABASE_ANON_KEY: SET (length:", SUPABASE_ANON_KEY.length, ")");
}

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.log("\n❌ HATA: .env.local dosyasına credentials ekle");
  process.exit(1);
}

// 2. Supabase client oluştur
console.log("\n2️⃣  SUPABASE CLIENT");
console.log("-------------------------------------------");
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
console.log("✅ Supabase client oluşturuldu");

// 3. Players tablosunu kontrol et
console.log("\n3️⃣  PLAYERS TABLE");
console.log("-------------------------------------------");
(async () => {
  try {
    const { data, error, count } = await supabase
      .from("players")
      .select("*", { count: "exact" });

    if (error) {
      console.log("❌ HATA:", error.message);
      console.log("   Kod:", error.code);
      process.exit(1);
    }

    console.log("✅ Players tablosu bağlandı");
    console.log("📊 Toplam oyuncu:", count);

    if (count === 0) {
      console.log("❌ HATA: Players tablosu boş!");
      console.log("   Çözüm: SQL_FIX_PLAYERS.sql dosyasını çalıştır");
      process.exit(1);
    }

    console.log("\n📋 Örnek oyuncular (ilk 3):");
    data?.slice(0, 3).forEach((player, i) => {
      console.log(`   ${i + 1}. ${player.name} (€${player.price.toLocaleString()})`);
      console.log(`      Pozisyon: ${player.positions.join(", ")}`);
    });

    // 4. Özet
    console.log("\n4️⃣  ÖZET");
    console.log("-------------------------------------------");
    console.log("✅ Environment variables: OK");
    console.log("✅ Supabase bağlantısı: OK");
    console.log("✅ Players tablosu: OK (" + count + " oyuncu)");
    console.log("\n✨ HER ŞEY YOLUNDA!");
    console.log("Şimdi localhost'ta 'npm run dev' ile test et");
    console.log("Futbolcular modal'de görülmeli");

  } catch (err) {
    console.log("❌ HATA:", err.message);
    process.exit(1);
  }
})();
