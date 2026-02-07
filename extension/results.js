document.addEventListener('DOMContentLoaded', () => {
    const yuklemeEkrani = document.getElementById('loader');
    const anaIcerik = document.getElementById('main-content');
    let sonSorguMetni = '';

    // Hafızadan son sorguyu ve sonucu getir
    chrome.storage.local.get(['lastQuery', 'aiResult'], (veri) => {
        if (!veri.lastQuery || !veri.aiResult) {
            anaIcerik.innerHTML = `<div class="card" style="text-align: center;"><p>Yeni bir analiz başlatmak için bir metin seçip sağ tıklayın veya uzantı simgesini kullanın.</p></div>`;
            yuklemeEkrani.style.display = 'none';
            anaIcerik.style.display = 'block';
            return;
        }
        
        sonSorguMetni = veri.lastQuery;
        document.getElementById('query-quote').textContent = `"${sonSorguMetni}"`;

        // Eğer hata varsa veya sonuç bozuksa
        if (veri.aiResult.isError || veri.aiResult.verdict === "HATA") {
            hatayiGoster(veri.aiResult.detailed_analysis);
        } else {
            sonuclariGoster(veri.aiResult);
        }

        yuklemeEkrani.style.display = 'none';
        anaIcerik.style.display = 'block';
    });

    // Yeniden Analiz Et Butonu
    document.getElementById('reanalyze-button').addEventListener('click', () => {
        if (sonSorguMetni) {
            yuklemeEkrani.style.display = 'flex';
            anaIcerik.style.display = 'none';
            chrome.runtime.sendMessage({ action: "reanalyze", text: sonSorguMetni });
        }
    });
});

// --- IKONLAR (Görsel Simgeler) ---
const SIMGELER = {
    dogru: `<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16"><path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zm-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z"/></svg>`,
    yanlis: `<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16"><path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zM5.354 4.646a.5.5 0 1 0-.708.708L7.293 8l-2.647 2.646a.5.5 0 0 0 .708.708L8 8.707l2.646 2.647a.5.5 0 0 0 .708-.708L8.707 8l2.647-2.646a.5.5 0 0 0-.708-.708L8 7.293 5.354 4.646z"/></svg>`,
    supheli: `<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16"><path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767L8.982 1.566zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5zm.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/></svg>`,
    manipulasyon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`,
    kategori: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" /></svg>`
};

// --- EĞİTİM KARTLARI SÖZLÜĞÜ (TAMAMEN TÜRKÇE) ---
const EGITIM_TEMALARI = {
    // 🔴 OLUMSUZ TEKNİKLER (MANİPÜLASYON)
    "Duygu Sömürüsü": {
        baslik: "Duygularınızla Oynanıyor Olabilir",
        icerik: "Bu içerik; öfke, üzüntü veya merhamet gibi duygularınızı tetikleyerek mantıklı düşünmenizi engellemeyi amaçlıyor. 'Yürek yakan', 'Gözyaşları sel oldu' gibi ifadelere karşı dikkatli olun."
    },
    "Tık Tuzağı (Clickbait)": {
        baslik: "Tık Tuzağına Dikkat!",
        icerik: "Başlık sizi meraklandırıyor ama içeriği gizliyor mu? 'Şok gelişme', 'Belli oldu' gibi ifadeler, sadece siteye trafik çekmek için kullanılan bir oltadır. Genellikle içerik boştur."
    },
    "Korku ve Panik Yayma": {
        baslik: "Korku ile Yönetilmeyin",
        icerik: "Metin sizi panikletmeye veya korkutmaya mı çalışıyor? 'Büyük kaos', 'Kan donduran' gibi abartılı ifadeler, sizi acele karar vermeye itmek için kullanılır. Sakin olun ve kaynağı kontrol edin."
    },
    "Komplo Teorisi": {
        baslik: "Büyük Resim mi, Büyük Hayal mi?",
        icerik: "Gizli güçler, kanıtlanamaz bağlantılar ve 'büyük oyun' söylemleri... Bu tür metinler karmaşık olayları basit (ama yanlış) düşmanlara bağlayarak sizi ikna etmeye çalışır."
    },
    "Bağlamdan Koparma": {
        baslik: "Eski Görüntü, Yeni Yalan",
        icerik: "Bu teknik, gerçek bir olayı veya fotoğrafı alıp, tamamen farklı ve yeni bir olaymış gibi sunar. Gördüğünüz görselin tarihini mutlaka kontrol edin."
    },
    "Sözde Bilim": {
        baslik: "Bilimsel Görünümlü Yanılgılar",
        icerik: "Metin karmaşık terimler kullanıyor ama bilimsel bir kaynak (makale, kurum) göstermiyor mu? 'Kuantum', 'Enerji', 'Frekans' gibi kelimelerle süslenen asılsız iddialara kanmayın."
    },
    "Siyasi Propaganda": {
        baslik: "Taraflı Bakış Açısı",
        icerik: "Bu metin objektif bilgi vermekten çok, bir görüşü yüceltmek veya diğerini yermek için yazılmış. Okurken yazarın amacının 'bilgilendirmek' değil 'ikna etmek' olduğunu unutmayın."
    },
    "Hiciv / Parodi": {
        baslik: "Bu Bir Şaka Olabilir!",
        icerik: "Bu metin gerçek bir haber değil, mizah veya eleştiri amaçlı yazılmış bir parodi (Zaytung vb.) olabilir. Ciddiye alıp paylaşmadan önce kaynağın türüne bakın."
    },

    // 🟢 OLUMLU TEKNİKLER (GÜVENLİ)
    "Veri ve Kanıt Odaklı": {
        baslik: "✅ Güvenilir Kaynak İşareti",
        icerik: "Harika! Bu metin iddialarını somut rakamlar, istatistikler ve doğrulanabilir kaynaklarla destekliyor. Bilgi kirliliği çağında aradığımız kalite budur."
    },
    "Objektif ve Tarafsız": {
        baslik: "✅ Temiz Gazetecilik",
        icerik: "Bu metin olayları yorum katmadan, tarafsız bir dille aktarıyor. Duygularınıza değil, mantığınıza hitap ediyor. Güvenle okuyabilirsiniz."
    },
    "Resmi ve Kurumsal": {
        baslik: "✅ Resmi Bilgi Kaynağı",
        icerik: "Bu içerik doğrudan yetkili bir kurumdan veya devlet organından geliyor. Birincil elden bilgi olduğu için yüksek doğruluk taşır."
    },
    "Bilgilendirici Analiz": {
        baslik: "✅ Öğretici İçerik",
        icerik: "Bu metin sadece haber vermiyor, aynı zamanda konunun arka planını detaylarıyla öğretiyor. Nitelikli ve eğitici bir içerikle karşı karşıyasınız."
    },

    // VARSAYILAN
    "Yok": {
        baslik: "Belirgin Bir Manipülasyon Yok",
        icerik: "Metinde bariz bir manipülasyon tekniği tespit edilmedi. Ancak her zaman eleştirel okuma yapmaya ve kaynakları kontrol etmeye devam edin."
    }
};

function hatayiGoster(mesaj) {
    anaKarariGuncelle({ verdict: 'HATA' });
    document.getElementById('query-quote').innerHTML = `<p style="color: var(--danger);"><b>Hata:</b> ${mesaj}</p>`;
    document.querySelector('.dashboard-grid').style.display = 'none';
    document.querySelector('.details-grid').style.display = 'none';
}

function sonuclariGoster(sonuc) {
    anaKarariGuncelle(sonuc);
    document.getElementById('verdict-summary-text').textContent = sonuc.summary || 'Özet bulunamadı.';

    // MANİPÜLASYON TİPİ
    const tespitEdilenTeknik = (sonuc.manipulation_type || 'Yok').trim();
    document.getElementById('manipulation-text').textContent = tespitEdilenTeknik;
    
    // İkon Rengini Ayarla (Yeşil/Kırmızı)
    const olumluTeknikler = ["Veri ve Kanıt Odaklı", "Objektif ve Tarafsız", "Resmi ve Kurumsal", "Bilgilendirici Analiz"];
    const teknikIkonu = document.getElementById('manipulation-icon');
    
    if (olumluTeknikler.includes(tespitEdilenTeknik)) {
        teknikIkonu.style.color = "var(--success)"; // Yeşil İkon
        teknikIkonu.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`;
    } else {
        teknikIkonu.style.color = "var(--danger)"; // Kırmızı İkon
        teknikIkonu.innerHTML = SIMGELER.manipulasyon;
    }

    // EĞİTİM KARTINI YÜKLE
    egitimKartiniYukle(tespitEdilenTeknik);

    const puan = parseInt(sonuc.accuracy_score, 10) || 0;
    document.getElementById('accuracy-score-text').textContent = `%${puan}`;
    document.getElementById('accuracy-bar-fill').style.width = `${puan}%`;

    document.getElementById('category-text').textContent = sonuc.category || 'Belirlenemedi';
    document.getElementById('category-icon').innerHTML = SIMGELER.kategori;

    document.getElementById('detailed-analysis-text').textContent = sonuc.detailed_analysis || "Detay yok.";

    const kaynaklarKutusu = document.getElementById('sources-container');
    kaynaklarKutusu.innerHTML = '';
    const kaynaklar = sonuc.sources || [];
    
    if (kaynaklar.length > 0) {
        kaynaklar.forEach(kaynak => {
            const guvenPuani = parseInt(kaynak.relevance_score, 10) || 0;
            // Renk Ayarı: 80+ Yeşil, 50-79 Turuncu, Altı Kırmızı
            let renk = '#EF4444'; 
            if (guvenPuani >= 80) renk = '#10B981';
            else if (guvenPuani >= 50) renk = '#F59E0B';

            const baslikHtml = kaynak.url ? `<a href="${kaynak.url}" target="_blank">${kaynak.title || 'Başlık Yok'}</a>` : (kaynak.title || 'Başlık Yok');
            
            const kart = document.createElement('div');
            kart.className = 'source-card-new';
            kart.innerHTML = `
                <div class="source-info">
                    <h4>${baslikHtml}</h4>
                    <p>${kaynak.summary || 'Özet mevcut değil.'}</p>
                </div>
                <div class="source-score-circle" style="--relevance: ${guvenPuani}; background: conic-gradient(${renk} calc(var(--relevance) * 1%), #E5E7EB 0);">
                    <span style="color: ${renk}">${guvenPuani}%</span>
                </div>
            `;
            kaynaklarKutusu.appendChild(kart);
        });
    } else {
        kaynaklarKutusu.innerHTML = '<p style="color: var(--muted); text-align: center;">Kaynak bulunamadı.</p>';
    }
}

function egitimKartiniYukle(teknikAdi) {
    const kutu = document.getElementById('education-cards-container');
    
    // Gelen veri sözlükte var mı kontrol et
    let tema = EGITIM_TEMALARI[teknikAdi];
    
    // Eğer tam eşleşme yoksa, içeriyor mu diye bak (Esnek Arama)
    if (!tema) {
        const anahtar = Object.keys(EGITIM_TEMALARI).find(k => teknikAdi.includes(k) || k.includes(teknikAdi));
        tema = EGITIM_TEMALARI[anahtar] || EGITIM_TEMALARI["Yok"];
    }

    kutu.innerHTML = `
        <div class="education-card-item">
            <h4>${tema.baslik}</h4>
            <p>${tema.icerik}</p>
        </div>
    `;
}

function anaKarariGuncelle(sonuc) {
    // API'den gelen 'verdict' İngilizce (kodun çalışması için), biz burada simgeye çeviriyoruz.
    const karar = (sonuc.verdict || 'HATA').toUpperCase();
    const etiket = document.getElementById('verdict-badge');
    const ikon = document.getElementById('verdict-icon');
    const metin = document.getElementById('verdict-text');
    
    // Alt tireleri boşlukla değiştir
    metin.textContent = karar.replace(/_/g, ' ');

    if (karar.includes('DOĞRU') && !karar.includes('KISMEN')) {
        etiket.className = 'verdict-badge verdict-dogru';
        ikon.innerHTML = SIMGELER.dogru;
    } else if (karar.includes('YANLIŞ')) {
        etiket.className = 'verdict-badge verdict-yanlis';
        ikon.innerHTML = SIMGELER.yanlis;
    } else {
        etiket.className = 'verdict-badge verdict-supheli';
        ikon.innerHTML = SIMGELER.supheli;
    }
}