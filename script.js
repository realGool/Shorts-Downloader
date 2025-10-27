const urlInput = document.getElementById('urlInput');
const downloadBtn = document.getElementById('downloadBtn');
const result = document.getElementById('result');
const resultContent = document.getElementById('resultContent');
const error = document.getElementById('error');
const errorMessage = document.querySelector('.error-message');

// Обработчик нажатия Enter
urlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        downloadBtn.click();
    }
});

// Обработчик нажатия на кнопку скачивания
downloadBtn.addEventListener('click', async () => {
    const url = urlInput.value.trim();
    
    if (!url) {
        showError('Пожалуйста, введите ссылку на видео');
        return;
    }

    if (!isValidYouTubeUrl(url)) {
        showError('Введите корректную ссылку на YouTube');
        return;
    }

    hideError();
    hideResult();
    setLoading(true);

    try {
        const response = await fetch('/api/download', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url }),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Ошибка при скачивании');
        }

        showResult(data);
    } catch (err) {
        showError(err.message || 'Произошла ошибка. Попробуйте еще раз.');
    } finally {
        setLoading(false);
    }
});

function isValidYouTubeUrl(url) {
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+/;
    return youtubeRegex.test(url);
}

function setLoading(isLoading) {
    downloadBtn.disabled = isLoading;
    const btnText = downloadBtn.querySelector('.btn-text');
    const btnLoader = downloadBtn.querySelector('.btn-loader');
    
    if (isLoading) {
        btnText.textContent = 'Загрузка...';
        btnLoader.style.display = 'inline-block';
    } else {
        btnText.textContent = 'Скачать';
        btnLoader.style.display = 'none';
    }
}

function showResult(data) {
    result.style.display = 'block';
    
    resultContent.innerHTML = `
        <div class="video-info">
            ${data.title ? `<p><strong>Название:</strong> ${data.title}</p>` : ''}
            ${data.duration ? `<p><strong>Длительность:</strong> ${data.duration}</p>` : ''}
        </div>
        <a href="${data.downloadUrl}" download class="download-link">
            ⬇️ Скачать видео
        </a>
    `;
}

function hideResult() {
    result.style.display = 'none';
}

function showError(message) {
    error.style.display = 'flex';
    errorMessage.textContent = message;
}

function hideError() {
    error.style.display = 'none';
}

