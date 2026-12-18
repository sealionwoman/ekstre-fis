// Üyelik ve deneme süresi. Ek kütüphane kullanmaz; Supabase'in Auth ve REST adreslerine doğrudan bağlanır.
// PDF ve ekstre içeriği hiçbir yere gönderilmez: sunucuya yalnızca e-posta, lisans bilgisi ve
// aynı ekstrenin iki kez sayılmaması için kart son 4 hane + dönemden üretilen tek yönlü özet (SHA-256) gider.
(function(){
  const A = window.UYELIK_AYAR || {};
  if(!A.supabaseUrl || !A.anonKey){ window.UYELIK = null; return; }   // üyelik kapalı
  const URL_ = A.supabaseUrl.replace(/\/+$/,""), KEY = A.anonKey, OT = "ekstreFis.oturum";
  const $ = id => document.getElementById(id);

  // ---------- oturum ----------
  function oturumOku(){ try{ return JSON.parse(localStorage.getItem(OT)); }catch(e){ return null; } }
  function oturumYaz(o){ if(o) localStorage.setItem(OT, JSON.stringify(o)); else localStorage.removeItem(OT); }
  function bagliantidanOturum(){   // e-postadaki giriş bağlantısından dönüş: #access_token=...&refresh_token=...
    if(!location.hash.includes("access_token")) return;
    const p = new URLSearchParams(location.hash.slice(1));
    const o = { access_token:p.get("access_token"), refresh_token:p.get("refresh_token"),
                bitis: Date.now() + (Number(p.get("expires_in"))||3600)*1000 };
    if(o.access_token && o.refresh_token) oturumYaz(o);
    history.replaceState(null, "", location.pathname + location.search);
  }
  function hataMetni(p){
    const h = new URLSearchParams((location.hash||"").slice(1));
    if(h.get("error_description")){ history.replaceState(null,"",location.pathname+location.search); return "Giriş bağlantısı geçersiz ya da süresi dolmuş. Yeni bağlantı isteyin."; }
    return p;
  }
  async function token(){
    let o = oturumOku(); if(!o) return null;
    if(Date.now() < o.bitis - 60000) return o.access_token;
    const r = await fetch(URL_+"/auth/v1/token?grant_type=refresh_token", { method:"POST",
      headers:{ apikey:KEY, "Content-Type":"application/json" }, body:JSON.stringify({ refresh_token:o.refresh_token }) });
    if(!r.ok){ oturumYaz(null); return null; }
    const j = await r.json();
    oturumYaz({ access_token:j.access_token, refresh_token:j.refresh_token, bitis:Date.now()+(j.expires_in||3600)*1000 });
    return j.access_token;
  }
  async function api(yol, secenek={}){
    const t = await token(); if(!t) throw Object.assign(new Error("Oturum yok"), {oturum:true});
    const r = await fetch(URL_+yol, { ...secenek, headers:{ apikey:KEY, Authorization:"Bearer "+t, "Content-Type":"application/json", ...(secenek.headers||{}) } });
    if(r.status===401){ oturumYaz(null); throw Object.assign(new Error("Oturum yok"), {oturum:true}); }
    if(!r.ok) throw new Error("Sunucu yanıtı: "+r.status);
    return r.status===204 ? null : r.json();
  }

  // ---------- arayüz ----------
  const css = document.createElement("style");
  css.textContent = `
#uyePerde{position:fixed;inset:0;background:color-mix(in srgb,var(--ink) 45%,transparent);display:flex;align-items:center;justify-content:center;padding:16px;z-index:50}
#uyeKutu{background:var(--paper);color:var(--ink);border-radius:14px;max-width:420px;width:100%;padding:26px 24px;box-shadow:0 10px 40px rgba(0,0,0,.25)}
#uyeKutu h2{margin:0 0 8px;font-size:21px} #uyeKutu p{margin:0 0 14px;color:var(--soft);font-size:15px;line-height:1.5}
#uyeKutu input{font:inherit;width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid var(--line);border-radius:9px;background:var(--paper);color:var(--ink);margin-bottom:12px}
#uyeKutu .msg{margin-top:12px}
#uyeBar{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:space-between;font-size:14px;color:var(--soft);border:1px solid var(--line);border-radius:10px;padding:8px 14px;margin:0 0 18px}
#uyeBar button{font:inherit;font-size:14px;background:none;border:none;color:var(--accent);cursor:pointer;padding:0}`;
  document.head.appendChild(css);

  function perde(html){
    let p = $("uyePerde");
    if(!html){ if(p) p.remove(); return; }
    if(!p){ p = document.createElement("div"); p.id="uyePerde"; p.setAttribute("role","dialog"); p.setAttribute("aria-modal","true"); document.body.appendChild(p); }
    p.innerHTML = '<div id="uyeKutu">'+html+'</div>';
  }
  function esc(s){ return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }
  const tarih = s => new Date(s).toLocaleDateString("tr-TR");

  function girisEkrani(not){
    perde(`<h2>Giriş yapın</h2>
      <p>E-posta adresinizi yazın, giriş bağlantısı gönderelim. Şifre gerekmez. İlk girişte 14 günlük ücretsiz deneme başlar.</p>
      <form id="uyeForm"><input type="email" id="uyeEposta" required autocomplete="email" placeholder="ornek@firma.com" aria-label="E-posta">
      <button class="primary" type="submit" id="uyeGonder">Giriş bağlantısı gönder</button></form>
      <div id="uyeMesaj" class="msg ${not?"bad":"hidden"}" role="status">${not?esc(not):""}</div>`);
    $("uyeForm").addEventListener("submit", async e=>{
      e.preventDefault();
      const ep = $("uyeEposta").value.trim(), b = $("uyeGonder"), m = $("uyeMesaj");
      b.disabled = true; m.className="msg"; m.textContent="Gönderiliyor…";
      try{
        const r = await fetch(URL_+"/auth/v1/otp?redirect_to="+encodeURIComponent(location.origin+location.pathname), { method:"POST",
          headers:{ apikey:KEY, "Content-Type":"application/json" }, body:JSON.stringify({ email:ep, create_user:true }) });
        if(r.status===429) throw new Error("Kısa süre içinde çok fazla istek geldi. Bir dakika sonra tekrar deneyin.");
        if(!r.ok) throw new Error("Bağlantı gönderilemedi. E-posta adresini kontrol edip tekrar deneyin.");
        m.className="msg ok"; m.textContent = ep+" adresine giriş bağlantısı gönderildi. E-postadaki bağlantıya bu cihazda tıklayın.";
      }catch(err){ m.className="msg bad"; m.textContent=err.message; }
      finally{ b.disabled=false; }
    });
  }
  function bitti(neden){
    const iletisim = A.iletisim ? "<p>"+esc(A.iletisim)+"</p>" : "";
    perde(`<h2>${neden==="hak"?"Deneme hakkınız doldu":"Deneme süreniz doldu"}</h2>
      <p>${neden==="hak"?"Ücretsiz denemedeki ekstre hakkınızı kullandınız.":"Lisansınızın süresi sona erdi."} Devam etmek için lisans almanız gerekiyor.</p>
      ${iletisim}<button class="ghost" id="uyeKapat">Kapat</button>`);
    $("uyeKapat").addEventListener("click",()=>perde(null));
  }
  function bar(l){
    let b = $("uyeBar");
    if(!b){ b=document.createElement("div"); b.id="uyeBar"; const h=document.querySelector("main h1"); h.parentNode.insertBefore(b,h); }
    let durum;
    if(!l) durum = "Lisans bilgisi bulunamadı.";
    else if(l.plan==="deneme"){
      const gun = Math.max(0, Math.ceil((new Date(l.bitis)-Date.now())/86400000));
      const kalan = l.ekstre_hakki==null ? "" : ", "+Math.max(0,l.ekstre_hakki-(l.kullanilan||0))+" ekstre hakkı";
      durum = "Ücretsiz deneme: "+gun+" gün"+kalan+" kaldı";
    } else durum = "Lisans: "+tarih(l.bitis)+" tarihine kadar geçerli";
    b.innerHTML = '<span>'+esc(l&&l.email||"")+' · '+esc(durum)+'</span><button type="button" id="uyeCikis">Çıkış yap</button>';
    $("uyeCikis").addEventListener("click", async ()=>{
      const t = oturumOku(); oturumYaz(null);
      if(t) fetch(URL_+"/auth/v1/logout",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+t.access_token}}).catch(()=>{});
      b.remove(); girisEkrani();
    });
  }
  async function lisansGetir(){
    const [l] = await api("/rest/v1/lisans_durumu?select=*");
    return l || null;
  }
  async function ozet(info){
    const metin = [(info.kart||"").replace(/\D/g,"").slice(-4), info.pb, info.baslangic||"", info.bitis].join("|");
    const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(metin));
    return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,"0")).join("");
  }

  // ---------- dışarıya açılan ----------
  window.UYELIK = {
    // Excel/CSV indirmeden önce çağrılır. true dönerse indirme devam eder.
    async indirmeIzni(info){
      try{
        const r = await api("/rest/v1/rpc/ekstre_kullan", { method:"POST", body:JSON.stringify({ ozet: await ozet(info) }) });
        try{ bar(await lisansGetir()); }catch(e){}
        if(r && r.izin) return true;
        bitti(r && r.neden); return false;
      }catch(e){
        if(e.oturum){ girisEkrani("Oturumunuz sona erdi. Tekrar giriş yapın."); return false; }
        throw new Error("Lisans kontrol edilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.");
      }
    }
  };

  async function basla(){
    const not = hataMetni(null);
    bagliantidanOturum();
    if(!oturumOku()){ girisEkrani(not); return; }
    try{ bar(await lisansGetir()); }
    catch(e){ if(e.oturum) girisEkrani("Oturumunuz sona erdi. Tekrar giriş yapın."); }
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", basla); else basla();
})();
