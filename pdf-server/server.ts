import express from 'express';
import type { Request, Response } from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.use('/files', express.static(path.join(__dirname, 'uploads')));
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Endpoint BARU: Mengambil daftar file PDF di folder uploads
app.get('/api/files', async (req: Request, res: Response) => {
  try {
    const files = await fs.readdir(UPLOADS_DIR);
    // Ambil file yang berekstensi .pdf dan hilangkan ekstensinya untuk ID
    const pdfFiles = files
      .filter((file) => file.endsWith('.pdf'))
      .map((file) => file.replace('.pdf', ''));
    res.json(pdfFiles);
  } catch (error) {
    res.status(500).json({ error: 'Gagal membaca folder uploads' });
  }
});

// Endpoint untuk menyimpan parameter stabilo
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

// Endpoint untuk mengambil parameter stabilo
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