import React, { useState, useEffect, useCallback } from 'react';
import 'react-pdf-highlighter/dist/style.css'; // Mencegah error 'absolutely positioned'
import { PdfLoader, PdfHighlighter, Highlight, Popup, AreaHighlight } from 'react-pdf-highlighter';
import type { IHighlight, NewHighlight } from 'react-pdf-highlighter';

const BASE_URL = 'http://localhost:3001';

export default function App() {
  const [files, setFiles] = useState<string[]>([]);
  const [currentDoc, setCurrentDoc] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<IHighlight[]>([]);

  // 1. Ambil daftar file saat aplikasi pertama kali dimuat
  useEffect(() => {
    fetch(`${BASE_URL}/api/files`)
      .then((res) => res.json())
      .then((data) => {
        setFiles(data);
        if (data.length > 0) setCurrentDoc(data[0]); // Pilih file pertama otomatis
      })
      .catch((err) => console.error("Gagal memuat daftar file", err));
  }, []);

  // 2. Ambil highlights setiap kali dokumen yang dipilih berubah
  useEffect(() => {
    if (!currentDoc) return;
    
    setHighlights([]); // Kosongkan stabilo saat ganti file
    fetch(`${BASE_URL}/api/highlights/${currentDoc}`)
      .then((res) => res.json())
      .then((data) => setHighlights(data))
      .catch((err) => console.error("Gagal memuat highlights", err));
  }, [currentDoc]);

  // Fungsi simpan ke server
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

  // 3. Handler Tambah Stabilo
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

  // 4. Handler Hapus Stabilo
  const deleteHighlight = (idToDelete: string) => {
    if (!currentDoc) return;

    setHighlights((prev) => {
      const updated = prev.filter((h) => h.id !== idToDelete);
      saveToServer(currentDoc, updated); // Timpa file JSON dengan data yang sudah dihapus
      return updated;
    });
  };

  return (
    <div style={{ height: '100vh', width: '100vw', display: 'flex', fontFamily: 'sans-serif' }}>
      
      {/* SIDEBAR - DAFTAR FILE */}
      <div style={{ width: '250px', backgroundColor: '#f4f4f4', padding: '20px', borderRight: '1px solid #ccc' }}>
        <h3>Daftar Dokumen</h3>
        {files.length === 0 ? (
          <p style={{ fontSize: '14px', color: 'gray' }}>Tidak ada file di folder uploads.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {files.map((file) => (
              <li key={file} style={{ marginBottom: '10px' }}>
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
                    cursor: 'pointer'
                  }}
                >
                  {file}.pdf
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* MAIN AREA - PDF VIEWER */}
      <div style={{ flex: 1, position: 'relative' }}>
        {!currentDoc ? (
          <div style={{ padding: '20px' }}>Pilih dokumen di sidebar untuk mulai.</div>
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
                      // MENAMBAHKAN TOMBOL HAPUS DI POPUP STABILO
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

