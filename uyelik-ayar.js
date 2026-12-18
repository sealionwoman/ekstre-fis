// Üyelik ayarları. İkisi de boşsa üyelik kapalıdır ve site bugünkü gibi herkese açık çalışır.
// Değerler Supabase'de Project Settings → API sayfasındadır. "anon public" anahtarı gizli değildir,
// sayfada görünmesi normaldir; "service_role" anahtarını buraya ASLA yazmayın.
window.UYELIK_AYAR = {
  supabaseUrl: "",      // ör. "https://abcdefgh.supabase.co"
  anonKey: "",          // ör. "eyJhbGciOi..."
  iletisim: ""          // deneme bitince gösterilecek iletişim metni, ör. "Lisans için: ornek@alanadi.com"
};
