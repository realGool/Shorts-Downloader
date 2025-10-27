const express = require('express');
const fs = require('fs');
const path = require('path');
const ytDlpWrap = require('yt-dlp-wrap').default;

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(__dirname));

// Создаем директорию для скачанных видео
const downloadsDir = path.join(__dirname, 'downloads');
if (!fs.existsSync(downloadsDir)) {
    fs.mkdirSync(downloadsDir);
}

// Инициализация yt-dlp
const ytDlp = new ytDlpWrap();

app.post('/api/download', async (req, res) => {
    try {
        const { url } = req.body;

        if (!url) {
            return res.status(400).json({ error: 'URL не указан' });
        }

        // Генерируем уникальное имя файла
        const timestamp = Date.now();
        const outputPath = path.join(downloadsDir, `video_${timestamp}`);

        // Получаем информацию о видео БЫСТРО
        const info = await ytDlp.getVideoInfo(url);
        
        // Оптимизированные параметры для максимальной скорости
        const args = [
            url,
            '-f', 'best[ext=mp4]/best',
            '-o', `${outputPath}.%(ext)s`,
            '--quiet',
            '--no-warnings',
            '--no-playlist',
            '--no-mtime',
            '--retries', '3',
            '--fragment-retries', '2',
        ];
        
        // Скачиваем видео и ждем завершения
        await ytDlp.execPromise(args);
        
        // Находим загруженный файл
        const files = fs.readdirSync(downloadsDir);
        const downloadedFile = files.find(f => f.startsWith(`video_${timestamp}`));
        
        if (!downloadedFile) {
            throw new Error('Файл не был загружен');
        }

        // Возвращаем информацию о скачанном файле
        res.json({
            success: true,
            title: info.title || info.uploader || 'Без названия',
            duration: info.duration ? formatDuration(info.duration) : 'Неизвестно',
            downloadUrl: `/downloads/${downloadedFile}`,
        });
        
    } catch (error) {
        console.error('Ошибка при скачивании:', error);
        res.status(500).json({ 
            error: 'Ошибка при скачивании видео: ' + error.message 
        });
    }
});

function formatDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

app.get('/downloads/:filename', (req, res) => {
    const filename = req.params.filename;
    const filePath = path.join(downloadsDir, filename);

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'Файл не найден' });
    }

    res.download(filePath, (err) => {
        if (err) {
            console.error('Ошибка при отправке файла:', err);
            res.status(500).json({ error: 'Ошибка при отправке файла' });
        }
    });
});

// Очистка старых файлов (опционально)
app.delete('/api/cleanup', (req, res) => {
    try {
        const files = fs.readdirSync(downloadsDir);
        const now = Date.now();
        let deletedCount = 0;

        files.forEach(file => {
            const filePath = path.join(downloadsDir, file);
            const stats = fs.statSync(filePath);
            const age = now - stats.mtimeMs;
            
            // Удаляем файлы старше 1 часа
            if (age > 60 * 60 * 1000) {
                fs.unlinkSync(filePath);
                deletedCount++;
            }
        });

        res.json({ deletedCount });
    } catch (error) {
        res.status(500).json({ error: 'Ошибка при очистке файлов' });
    }
});

app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});

