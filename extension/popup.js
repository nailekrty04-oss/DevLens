document.addEventListener('DOMContentLoaded', () => {
    const checkButton = document.getElementById('check-button');
    const textInput = document.getElementById('text-input');
    // EKLEME: Temizle butonu değişkeni
    const clearButton = document.getElementById('clear-button'); 

    // EKLEME: Temizle butonunun işlevi
    if(clearButton) {
        clearButton.addEventListener('click', () => {
            textInput.value = ''; // Metin alanını boşalt
            textInput.focus(); // İmleci metin alanına odakla
        });
    }
    // EKLEME SONU

    checkButton.addEventListener('click', () => {
        const textToSearch = textInput.value.trim(); // EKLEME: trim eklendi
        if (textToSearch) {
            // EKLEME: Kullanıcıya geri bildirim
            checkButton.textContent = "Analiz Ediliyor...";
            checkButton.disabled = true; 
            if(clearButton) clearButton.disabled = true; 
            // EKLEME SONU

            chrome.runtime.sendMessage({
                action: "checkFactFromPopup",
                text: textToSearch
            });
            window.close();
        }
    });
});