// background.js - GÜNCELLENMİŞ

// İsteği Google'a değil, senin çalıştırdığın sunucuya atıyoruz
const API_URL = "http://localhost:3000/api/analyze";

chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({ id: "checkFact", title: "'%s' metnini Doğruluk Köprüsü ile analiz et", contexts: ["selection"] });
});

chrome.contextMenus.onClicked.addListener(async (info) => await startProcess(info.selectionText));

chrome.runtime.onMessage.addListener(async (request, sender, sendResponse) => {
    if (request.action === "checkFactFromPopup" || request.action === "reanalyze") {
        await startProcess(request.text);
    }
    return true;
});

async function startProcess(text) {
    if (!text) return;
    showNotification("Analiz Başladı...", "Sunucu verileri inceliyor...");
    
    const aiResult = await getAiAnalysis(text);
    
    await chrome.storage.local.set({ 'lastQuery': text, 'aiResult': aiResult });
    
    const resultsUrl = chrome.runtime.getURL("results.html");
    const tabs = await chrome.tabs.query({ url: resultsUrl });
    if (tabs.length > 0) {
        chrome.tabs.reload(tabs[0].id);
        chrome.tabs.update(tabs[0].id, { active: true });
    } else {
        chrome.tabs.create({ url: resultsUrl, active: true });
    }
}

async function getAiAnalysis(text) {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text })
        });

        if (!response.ok) throw new Error(`Sunucu Hatası: ${response.status}`);
        
        const data = await response.json();
        return data;

    } catch (error) {
        console.error("Hata:", error);
        return { 
            isError: true, verdict: "HATA", 
            summary: "Sunucuya bağlanılamadı.", 
            detailed_analysis: "Lütfen 'node server.js' komutunun çalıştığından emin olun." 
        };
    }
}

function showNotification(title, message) {
    chrome.notifications.create({ type: "basic", iconUrl: "images/icon48.png", title, message });
}