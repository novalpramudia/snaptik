const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');
const Tiktok = require('@tobyg74/tiktok-api-dl');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/**
 * Normalisasi hasil dari 3 versi API yang berbeda menjadi satu format seragam
 * supaya frontend tidak perlu tahu versi mana yang berhasil.
 */
function normalizeResult(version, result) {
  if (version === 'v1') {
    const video = result.video;
    return {
      type: result.type === 'image' ? 'image' : 'video',
      desc: result.desc || '',
      author: result.author?.nickname || result.author?.username || '',
      cover: result.cover?.[0] || result.originCover?.[0] || '',
      videoUrl: video?.playAddr?.[0] || video?.downloadAddr?.[0] || '',
      images: result.images || [],
      musicUrl: result.music?.playUrl?.[0] || '',
    };
  }

  if (version === 'v2') {
    return {
      type: result.type || 'video',
      desc: result.desc || '',
      author: result.author?.nickname || '',
      cover: '',
      videoUrl: result.video?.playAddr || result.direct || '',
      images: result.images || [],
      musicUrl: result.music?.playUrl || '',
    };
  }

  // v3
  return {
    type: result.type || 'video',
    desc: result.desc || '',
    author: result.author?.nickname || '',
    cover: '',
    videoUrl: result.videoHD || result.videoWatermark || '',
    images: result.images || [],
    musicUrl: result.music || '',
  };
}

/**
 * Coba beberapa versi API secara berurutan. Kalau satu gagal atau tidak
 * mengembalikan link video, lanjut ke versi berikutnya.
 */
async function downloadWithFallback(url) {
  const versions = ['v1', 'v3', 'v2'];
  let lastError = 'Semua metode gagal.';

  for (const version of versions) {
    try {
      const response = await Tiktok.Downloader(url, { version });

      if (response.status === 'success' && response.result) {
        const normalized = normalizeResult(version, response.result);
        if (normalized.videoUrl || normalized.images.length > 0) {
          return { ...normalized, methodUsed: version };
        }
      }
      lastError = response.message || `Versi ${version} tidak mengembalikan hasil.`;
    } catch (err) {
      lastError = err.message;
    }
  }

  throw new Error(lastError);
}

app.get('/api/download', async (req, res) => {
  const { url } = req.query;

  if (!url || !/tiktok\.com/.test(url)) {
    return res.status(400).json({ error: 'Link TikTok tidak valid.' });
  }

  try {
    const result = await downloadWithFallback(url);
    res.json(result);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({
      error: `Gagal memproses link: ${err.message}`,
    });
  }
});

// Proxy stream supaya tombol download tidak kena CORS/hotlink protection
app.get('/api/stream', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).send('Missing url');

  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Referer: 'https://www.tiktok.com/',
      },
      responseType: 'stream',
    });
    res.setHeader('Content-Disposition', 'attachment; filename="tiktok-video.mp4"');
    response.data.pipe(res);
  } catch (err) {
    res.status(500).send('Gagal mengunduh video.');
  }
});

app.listen(PORT, () => {
  console.log(`Server jalan di http://localhost:${PORT}`);
});
