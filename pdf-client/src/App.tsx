import React, { useState, useEffect, useCallback } from 'react';
import 'react-pdf-highlighter/dist/style.css';
import { PdfLoader, PdfHighlighter, Highlight, Popup, AreaHighlight } from 'react-pdf-highlighter';
import type { IHighlight, NewHighlight } from 'react-pdf-highlighter';

const BASE_URL = 'http://localhost:3001';

export default function App() {
  const [files, setFiles] = useState<string[]>([]);
  const [currentDoc, setCurrentDoc] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<IHighlight[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  // 1. Fungsi untuk mengambil daftar file (dipisahkan agar bisa dipanggil ulang)
  const fetchFiles = useCallback(() => {
    fetch(`${BASE_URL}/api/files`)
      .then((res) => res.json())
      .then((data) => {
        setFiles(data);
        // Pilih otomatis jika belum ada yang terpilih dan ada file tersedia
        if (data.length > 0 && !currentDoc) setCurrentDoc(data[0]);
      })
      .catch((err) => console.error("Gagal memuat daftar file", err));
  }, [currentDoc]);

  // Panggil fetchFiles saat komponen pertama kali dimuat
  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  // 2. Ambil highlights setiap kali dokumen yang dipilih berubah
  useEffect(() => {
    if (!currentDoc) return;
    setHighlights([]);
    fetch(`${BASE_URL}/api/highlights/${currentDoc}`)
      .then((res) => res.json())
      .then((data) => setHighlights(data))
      .catch((err) => console.error("Gagal memuat highlights", err));
  }, [currentDoc]);

  // 3. Handler Upload File
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('pdfFile', file); // 'pdfFile' harus sama dengan yang di upload.single() backend

    try {
      const res = await fetch(`${BASE_URL}/api/upload`, {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        // Reset input file
        event.target.value = '';
        // Refresh daftar file
        fetchFiles();
      } else {
        alert("Gagal mengunggah file");
      }
    } catch (error) {
      console.error("Error saat upload", error);
    } finally {
      setIsUploading(false);
    }
  };

  const saveToServer = async (docId: string, newHighlights: IHighlight[]) => {
    try {
      await fetch(`${BASE_URL}/api/highlights/${docId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newHighlights),
      });
    } catch (error) {
      console.error("Gagal menyimpan ke server", error);
    }
  };

  const addHighlight = useCallback((highlight: NewHighlight) => {
    if (!currentDoc) return;
    const newHighlight: IHighlight = {
      ...highlight,
      id: String(new Date().getTime()),
    };
    setHighlights((prev) => {
      const updated = [...prev, newHighlight];
      saveToServer(currentDoc, updated);
      return updated;
    });
  }, [currentDoc]);

  const deleteHighlight = (idToDelete: string) => {
    if (!currentDoc) return;
    setHighlights((prev) => {
      const updated = prev.filter((h) => h.id !== idToDelete);
      saveToServer(currentDoc, updated);
      return updated;
    });
  };

  return (
    <div style={{ height: '100vh', width: '100vw', display: 'flex', fontFamily: 'sans-serif' }}>
      
      {/* SIDEBAR */}
      <div style={{ width: '280px', backgroundColor: '#f4f4f4', padding: '20px', borderRight: '1px solid #ccc', display: 'flex', flexDirection: 'column' }}>
        <h3>Daftar Dokumen</h3>
        
        {/* AREA UPLOAD */}
        <div style={{ marginBottom: '20px', padding: '10px', backgroundColor: '#e9ecef', borderRadius: '5px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '14px' }}>
            Unggah PDF Baru:
          </label>
          <input 
            type="file" 
            accept="application/pdf" 
            onChange={handleFileUpload}
            disabled={isUploading}
            style={{ width: '100%', fontSize: '13px' }}
          />
          {isUploading && <span style={{ fontSize: '12px', color: '#007bff' }}>Mengunggah...</span>}
        </div>

        {/* LIST FILE */}
        <div style={{ overflowY: 'auto', flex: 1 }}>
          {files.length === 0 ? (
            <p style={{ fontSize: '14px', color: 'gray' }}>Tidak ada file di server.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {files.map((file) => (
                <li key={file} style={{ marginBottom: '8px' }}>
                  <button
                    onClick={() => setCurrentDoc(file)}
                    style={{
                      width: '100%',
                      padding: '10px',
                      textAlign: 'left',
                      backgroundColor: currentDoc === file ? '#007bff' : '#fff',
                      color: currentDoc === file ? '#fff' : '#000',
                      border: '1px solid #ccc',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      wordBreak: 'break-word'
                    }}
                  >
                    {file}.pdf
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* MAIN AREA - PDF VIEWER */}
      <div style={{ flex: 1, position: 'relative' }}>
        {!currentDoc ? (
          <div style={{ padding: '20px' }}>Silakan unggah atau pilih dokumen di sidebar untuk mulai.</div>
        ) : (
          <PdfLoader url={`${BASE_URL}/files/${currentDoc}.pdf`} beforeLoad={<div>Memuat PDF...</div>}>
            {(pdfDocument) => (
              <PdfHighlighter
                pdfDocument={pdfDocument}
                enableAreaSelection={(event) => event.altKey}
                onScrollChange={() => {}}
                scrollRef={() => {}}
                onSelectionFinished={(position, content, hideTipAndSelection) => (
                  <button
                    onClick={() => {
                      addHighlight({ content, position, comment: { text: '', emoji: '' } });
                      hideTipAndSelection();
                    }}
                    style={{ background: '#ffeb3b', padding: '8px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                  >
                    Tambahkan Stabilo
                  </button>
                )}
                highlightTransform={(highlight, index, setTip, hideTip, viewportToScaled, screenshot, isScrolledTo) => {
                  const isTextHighlight = !Boolean(highlight.content && highlight.content.image);
                  const component = isTextHighlight ? (
                    <Highlight isScrolledTo={isScrolledTo} position={highlight.position} comment={highlight.comment} />
                  ) : (
                    <AreaHighlight isScrolledTo={isScrolledTo} highlight={highlight} onChange={() => {}} />
                  );

                  return (
                    <Popup
                      popupContent={
                        <div style={{ padding: '5px' }}>
                          <button 
                            onClick={() => deleteHighlight(highlight.id)}
                            style={{ background: '#ff4d4f', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '3px', cursor: 'pointer' }}
                          >
                            Hapus Stabilo
                          </button>
                        </div>
                      }
                      onMouseOver={(popupContent) => setTip(highlight, () => popupContent)}
                      onMouseOut={hideTip}
                      key={index}
                    >
                      {component}
                    </Popup>
                  );
                }}
                highlights={highlights}
              />
            )}
          </PdfLoader>
        )}
      </div>
    </div>
  );
}