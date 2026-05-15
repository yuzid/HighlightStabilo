import express from 'express';
import type { Request, Response } from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';

const app = express();
const PORT = 3001;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors());
app.use(express.json());

const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

app.use('/files', express.static(UPLOADS_DIR));

// KONFIGURASI MULTER UNTUK UPLOAD FILE
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR); // Simpan di folder uploads
  },
  filename: (req, file, cb) => {
    // Hilangkan spasi pada nama file agar URL lebih aman
    const safeName = file.originalname.replace(/\s+/g, '_');
    cb(null, safeName);
  }
});
const upload = multer({ storage });

// Endpoint BARU: Menerima upload file PDF
app.post('/api/upload', upload.single('pdfFile'), (req: Request, res: Response) => {
  if (!req.file) {
     res.status(400).json({ error: 'Tidak ada file yang diunggah' });
     return;
  }
  res.json({ message: 'File berhasil diunggah', filename: req.file.filename });
});

// Endpoint: Mengambil daftar file PDF
app.get('/api/files', async (req: Request, res: Response) => {
  try {
    const files = await fs.readdir(UPLOADS_DIR);
    const pdfFiles = files
      .filter((file) => file.endsWith('.pdf'))
      .map((file) => file.replace('.pdf', ''));
    res.json(pdfFiles);
  } catch (error) {
    res.status(500).json({ error: 'Gagal membaca folder uploads' });
  }
});

// Endpoint: Menyimpan parameter stabilo
app.post('/api/highlights/:docId', async (req: Request, res: Response) => {
  const { docId } = req.params;
  const highlights = req.body; 
  try {
    const filePath = path.join(DATA_DIR, `${docId}.json`);
    await fs.writeFile(filePath, JSON.stringify(highlights, null, 2));
    res.json({ message: 'Highlights berhasil disimpan!' });
  } catch (error) {
    res.status(500).json({ error: 'Gagal menyimpan file JSON' });
  }
});

// Endpoint: Mengambil parameter stabilo
app.get('/api/highlights/:docId', async (req: Request, res: Response) => {
  const { docId } = req.params;
  try {
    const filePath = path.join(DATA_DIR, `${docId}.json`);
    const data = await fs.readFile(filePath, 'utf-8');
    res.json(JSON.parse(data));
  } catch (error) {
    res.json([]);
  }
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
