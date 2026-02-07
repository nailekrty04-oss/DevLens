require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// 1. GEMINI BAĞLANTISI VE GOOGLE ARAMA ARACI (BURASI ÇOK ÖNEMLİ)
const genAI = new GoogleGenerativeAI(process.env.API_KEY);
const model = genAI.getGenerativeModel({
    model: "gemini-2.0-flash",
    tools: [
        { googleSearch: {} } // <-- İşte dedektifin internete açılan gözü!
    ]
});

// 2. DEVLEN V4.0 - EVRENSEL ANALİST PROMPT (Final Versiyon)
const generatePrompt = (text) => `
Sen, 'Dijital Doğruluk Müfettişi'sin (DevLens AI). 
Görevin: Sana verilen metni Google Arama motorunu kullanarak derinlemesine araştırmak, doğruluğunu teyit etmek ve yazım tekniğini analiz etmektir.

**ADIM 1: ARAŞTIR VE PUANLA (Scoring Algorithm)**
- Metindeki iddiaları Google'da arat.
- Bulduğun kaynaklara şu cetvele göre 'relevance_score' (0-100) ver:
  * Resmi Kurumlar / Akademik (.gov, .edu, WHO, TDK): 90-100
  * Uluslararası Ajanslar / Büyük Medya (Reuters, AA, BBC): 80-89
  * Genel Haber Siteleri: 60-79
  * Sosyal Medya / Blog / Youtube: 0-50

**ADIM 2: TEKNİK VE ÜSLUP ANALİZİ (Genişletilmiş Liste)**
Metnin niyetini ve dilini incele. Aşağıdaki listelerden EN UYGUN olanı seç:

🔴 **OLUMSUZ TEKNİKLER (Manipülasyon):**
- **Duygu Sömürüsü:** (Aşırı duygusal, "Şok", "Dehşet", "Yürek yakan" ifadeleri)
- **Tık Tuzağı (Clickbait):** (Merak uyandıran ama bilgi vermeyen, "Belli oldu", "Az sonra" başlıkları)
- **Korku ve Panik Yayma:** ("Kan donduran", "Büyük kaos", "Tehlike kapıda" dili)
- **Komplo Teorisi:** (Gizli güçler, büyük oyun, kanıtsız bağlantılar)
- **Bağlamdan Koparma:** (Eski veya alakasız olayları yeniymiş gibi sunma)
- **Siyasi Propaganda:** (Tek taraflı övme veya yerme, partizan dil)
- **Sözde Bilim:** (Bilimsel gibi görünen ama kanıtsız uydurma iddialar)
- **Hiciv / Parodi:** (Zaytung tarzı, şaka amaçlı içerik)

🟢 **OLUMLU TEKNİKLER (Güven Sinyalleri):**
- **Veri ve Kanıt Odaklı:** (Rakam, istatistik ve somut kaynaklara dayanan net anlatım)
- **Objektif ve Tarafsız:** (Yorum katmadan, sadece olayları aktaran dil)
- **Resmi ve Kurumsal:** (Devlet, belediye veya kurumların resmi duyuru dili)
- **Bilgilendirici Analiz:** (Bir konuyu detaylarıyla öğreten, eğiten içerik)

**ADIM 3: ÇIKTI OLUŞTUR**
Analiz sonucunu sadece aşağıdaki JSON formatında ver. 'sources' listesi asla boş kalamaz.

**JSON ÇIKTI FORMATI:**
{
  "verdict": "['DOĞRU', 'YANLIŞ', 'ŞÜPHELİ', 'BAĞLAM DIŞI', 'HİCİV']",
  "accuracy_score": "[0-100 arası güven puanı]",
  "category": "[Gündem / Sağlık / Ekonomi / Bilim / Siyaset / Sosyal Medya]",
  "summary": "[Kullanıcı için 1-2 cümlelik net, Türkçe özet]",
  "detailed_analysis": "[Bulduğun kanıtlarla olayı Türkçe olarak detaylıca açıkla. Neden bu kararı verdiğini belirt.]",
  "manipulation_type": "[Yukarıdaki KIRMIZI veya YEŞİL listeden seçtiğin tekniği buraya aynen yaz]",
  "sources": [
    { 
      "title": "Kaynak Başlığı", 
      "url": "https://...", 
      "summary": "Kısa açıklama",
      "relevance_score": "85" 
    }
  ]
}

**ANALİZ EDİLECEK METİN:** "${text}"`;

// 3. API ENDPOINT
app.post('/api/analyze', async (req, res) => {
    try {
        const { text } = req.body;
        console.log("Analiz İsteği (V4.0):", text?.substring(0, 30) + "...");
        
        const result = await model.generateContent(generatePrompt(text));
        const response = await result.response;
        
        let textResponse = response.text().replace(/```json/g, '').replace(/```/g, '').trim();
        const firstBracket = textResponse.indexOf('{');
        const lastBracket = textResponse.lastIndexOf('}');
        
        if (firstBracket !== -1 && lastBracket !== -1) {
            const cleanJson = JSON.parse(textResponse.substring(firstBracket, lastBracket + 1));
            res.json(cleanJson);
        } else {
            throw new Error("AI yanıtı JSON formatında değil.");
        }
    } catch (error) {
        console.error("Hata:", error);
        res.status(500).json({ 
            isError: true, 
            verdict: "HATA", 
            summary: "Sunucu hatası veya AI yanıt veremedi.",
            detailed_analysis: error.message 
        });
    }
});

app.listen(port, () => {
    console.log(`🚀 DevLens V4.0 Sunucusu Hazır: http://localhost:${port}`);
});