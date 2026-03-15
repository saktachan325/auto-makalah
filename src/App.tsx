/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  FileText, 
  Loader2, 
  Printer, 
  BookOpen, 
  User, 
  GraduationCap, 
  Settings,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";

// --- Types & Interfaces ---

interface Author {
  id: string;
  name: string;
  nim: string;
}

interface Problem {
  id: string;
  text: string;
}

interface Reference {
  tipe: string;
  penulis: string;
  tahun: string;
  judul: string;
  penerbit: string;
  halamanKutipan: string;
  link: string;
}

interface PoinPembahasan {
  namaPoin: string;
  isiParagraf: string[];
}

interface SubBabPembahasan {
  subJudul: string;
  poinPoin: PoinPembahasan[];
}

interface MakalahData {
  latarBelakang: string[];
  rumusanMasalah: string[];
  tujuan: string[];
  pembahasan: SubBabPembahasan[];
  kesimpulan: string[];
  saran: string[];
  referensi: Reference[];
}

// --- Main Component ---

export default function App() {
  // Form State
  const [title, setTitle] = useState('');
  const [course, setCourse] = useState('');
  const [lecturer, setLecturer] = useState('');
  const [authors, setAuthors] = useState<Author[]>([{ id: '1', name: '', nim: '' }]);
  const [problemMode, setProblemMode] = useState<'auto' | 'manual'>('auto');
  const [autoProblemCount, setAutoProblemCount] = useState(3);
  const [manualProblems, setManualProblems] = useState<Problem[]>([{ id: '1', text: '' }]);
  const [numBooks, setNumBooks] = useState(3);
  const [numJournals, setNumJournals] = useState(5);

  // App State
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [generatedData, setGeneratedData] = useState<MakalahData | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  // --- Handlers ---

  const addAuthor = () => {
    setAuthors([...authors, { id: Math.random().toString(36).substr(2, 9), name: '', nim: '' }]);
  };

  const removeAuthor = (id: string) => {
    if (authors.length > 1) {
      setAuthors(authors.filter(a => a.id !== id));
    }
  };

  const updateAuthor = (id: string, field: keyof Author, value: string) => {
    setAuthors(authors.map(a => a.id === id ? { ...a, [field]: value } : a));
  };

  const addProblem = () => {
    setManualProblems([...manualProblems, { id: Math.random().toString(36).substr(2, 9), text: '' }]);
  };

  const removeProblem = (id: string) => {
    if (manualProblems.length > 1) {
      setManualProblems(manualProblems.filter(p => p.id !== id));
    }
  };

  const updateProblem = (id: string, value: string) => {
    setManualProblems(manualProblems.map(p => p.id === id ? { ...p, text: value } : p));
  };

  // --- AI Generation Logic ---

  const generateMakalah = async () => {
    if (!title || !course || !lecturer) {
      setError('Mohon lengkapi data judul, mata kuliah, dan dosen.');
      return;
    }

    setLoading(true);
    setError(null);
    setLoadingStep('Menghubungkan ke Profesor AI...');

    const problemsText = problemMode === 'auto' 
      ? `Buatkan ${autoProblemCount} rumusan masalah secara otomatis.` 
      : `Gunakan rumusan masalah berikut: ${manualProblems.map(p => p.text).join(', ')}`;

    const prompt = `
      BERTINDAKLAH SEBAGAI PROFESOR AKADEMIK YANG SANGAT KETAT DAN DISIPLIN.
      Tugas Anda adalah menyusun draf makalah lengkap dengan standar kualitas jurnal SINTA 2.
      
      DATA INPUT:
      Judul: ${title}
      Mata Kuliah: ${course}
      Dosen Pengampu: ${lecturer}
      Rumusan Masalah: ${problemsText}
      Target Referensi: ${numBooks} Buku dan ${numJournals} Jurnal Nasional.

      INSTRUKSI KHUSUS (WAJIB DIPATUHI):
      1. TARGET PANJANG: Makalah harus sangat mendalam, target 3000-4000 kata.
      2. ATURAN PARAGRAF (MUTLAK): Setiap paragraf di semua bagian WAJIB minimal 5 baris dan maksimal 7 baris (sekitar 70-100 kata). Dilarang keras membuat paragraf pendek atau terlalu panjang.
      3. PEMBAHASAN: 
         - Bagi menjadi Sub-Bab sesuai jumlah rumusan masalah.
         - Tiap Sub-Bab WAJIB memiliki minimal 3-4 Poin Analitis.
         - Tiap Poin Analitis diuraikan dalam minimal 5-7 paragraf berkualitas tinggi.
         - Gunakan Body Note secara konsisten (Contoh: (Sugiyono, 2021: 112)).
      4. REFERENSI (ZERO TOLERANCE - VERIFIKASI KETAT):
         - WAJIB MENGGUNAKAN DATA NYATA. Gunakan fitur Google Search untuk memverifikasi keberadaan jurnal/buku tersebut.
         - Prioritaskan Jurnal Nasional Indonesia terakreditasi (SINTA 1-4) atau Jurnal Internasional bereputasi.
         - Tahun terbit: 2020-2026.
         - Link akses WAJIB menggunakan format Google Scholar Query yang akurat: https://scholar.google.com/scholar?q=JUDUL+LENGKAP+PENULIS.
         - DILARANG KERAS MENGARANG (HALUSINASI) NAMA PENULIS, JUDUL, ATAU TAHUN. Jika data tidak ditemukan di pencarian real-time, cari referensi lain yang benar-benar ada.
         - Isi pembahasan harus sinkron dengan referensi yang dikutip (Body Note).
      5. BAHASA: Gunakan bahasa Indonesia formal, akademis, multiperspektif, dan analitis.

      OUTPUT HARUS DALAM FORMAT JSON BERIKUT:
      {
        "latarBelakang": ["paragraf 1", "paragraf 2", "..."],
        "rumusanMasalah": ["rumusan 1", "rumusan 2"],
        "tujuan": ["tujuan 1", "tujuan 2"],
        "pembahasan": [
          {
            "subJudul": "...",
            "poinPoin": [
              {
                "namaPoin": "...",
                "isiParagraf": ["paragraf 1", "paragraf 2", "..."]
              }
            ]
          }
        ],
        "kesimpulan": ["paragraf 1", "paragraf 2"],
        "saran": ["paragraf 1", "paragraf 2"],
        "referensi": [
          {
            "tipe": "Buku/Jurnal",
            "penulis": "...",
            "tahun": "...",
            "judul": "...",
            "penerbit": "...",
            "halamanKutipan": "...",
            "link": "https://scholar.google.com/scholar?q=..."
          }
        ]
      }
    `;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      setError('API Key tidak ditemukan. Mohon konfigurasi di Secrets.');
      setLoading(false);
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    const modelName = "gemini-3.1-pro-preview";

    let useSearch = true;

    const performGeneration = async (searchEnabled: boolean) => {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          temperature: 0.4, // Lower temperature for more factual consistency
          tools: searchEnabled ? [{ googleSearch: {} }] : []
        }
      });
      return response;
    };

    try {
      setLoadingStep('Melakukan riset literatur mendalam...');
      let response;
      
      try {
        response = await performGeneration(useSearch);
      } catch (apiErr: any) {
        // Handle conflict between Search and JSON mode or other API restrictions
        const errorMessage = apiErr.message || '';
        if (errorMessage.includes('400') || errorMessage.includes('401') || errorMessage.includes('403') || errorMessage.includes('not supported')) {
          console.warn(`API Error. Retrying without Search Grounding...`, apiErr);
          setLoadingStep('Mengoptimalkan memori AI (Mode Standar)...');
          useSearch = false;
          response = await performGeneration(useSearch);
        } else {
          throw apiErr;
        }
      }

      if (!response || !response.text) {
        throw new Error('Gagal menerima respon valid dari AI.');
      }

      const textResponse = response.text;
      const parsedData: MakalahData = JSON.parse(textResponse);
      
      setGeneratedData(parsedData);
      setShowPreview(true);
    } catch (err: any) {
      console.error(err);
      setError(`Terjadi kesalahan: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // --- Rendering Helpers ---

  if (showPreview && generatedData) {
    return (
      <div className="min-h-screen bg-neutral-100 py-10 px-4 print:p-0 print:bg-white">
        <div className="max-w-5xl mx-auto mb-8 flex justify-between items-center no-print">
          <button 
            onClick={() => setShowPreview(false)}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors shadow-sm"
          >
            <ChevronRight className="rotate-180 w-4 h-4" />
            Kembali ke Form
          </button>
          <div className="flex gap-3">
            <button 
              onClick={() => {
                const header = `
                  <html xmlns:o='urn:schemas-microsoft-com:office:office' 
                        xmlns:w='urn:schemas-microsoft-com:office:word' 
                        xmlns='http://www.w3.org/TR/REC-html40'>
                  <head>
                    <meta charset='utf-8'>
                    <style>
                      body { font-family: 'Times New Roman', serif; line-height: 1.5; font-size: 12pt; }
                      h1, h2, h3, h4 { text-align: center; text-transform: uppercase; }
                      .text-justify { text-align: justify; }
                      .indent { text-indent: 48px; }
                      table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                      th, td { border: 1px solid black; padding: 8px; text-align: left; }
                      .page-break { page-break-after: always; }
                      .center { text-align: center; }
                      .right { text-align: right; }
                    </style>
                  </head>
                  <body>
                `;
                const footer = "</body></html>";
                
                // Constructing the content manually to ensure clean formatting for Word
                let content = "";
                
                // Cover
                content += `
                  <div class="page-break center">
                    <h1 style="font-size: 16pt;">MAKALAH</h1>
                    <h2 style="font-size: 14pt;">${title}</h2>
                    <br><br><br>
                    <p><i>Diajukan untuk memenuhi tugas mata kuliah ${course}</i></p>
                    <br><br>
                    <p><b>Disusun Oleh:</b></p>
                    ${authors.map(a => `<p>${a.name} (${a.nim})</p>`).join('')}
                    <br><br>
                    <p><b>DOSEN PENGAMPU:</b></p>
                    <p>${lecturer}</p>
                    <br><br><br>
                    <p><b>PROGRAM STUDI ${course.split(' ')[0]}</b></p>
                    <p><b>FAKULTAS TARBIYAH</b></p>
                    <p><b>INSTITUT AGAMA ISLAM NEGERI MADURA</b></p>
                    <p><b>${new Date().getFullYear()}</b></p>
                  </div>
                `;

                // Kata Pengantar
                content += `
                  <div class="page-break">
                    <h2>KATA PENGANTAR</h2>
                    <p class="text-justify indent">Puji syukur kami panjatkan ke hadirat Allah SWT, yang telah melimpahkan rahmat, taufik, serta hidayah-Nya sehingga kami dapat menyelesaikan makalah yang berjudul "${title}" ini tepat pada waktunya. Makalah ini disusun guna memenuhi tugas akademik pada mata kuliah ${course} di bawah bimbingan Bapak/Ibu ${lecturer}.</p>
                    <p class="text-justify indent">Kami menyadari sepenuhnya bahwa dalam proses penyusunan makalah ini, kami mendapatkan banyak bantuan, dukungan, serta bimbingan dari berbagai pihak. Oleh karena itu, kami menyampaikan ucapan terima kasih yang sebesar-besarnya kepada Bapak/Ibu ${lecturer} selaku dosen pengampu yang telah memberikan arahan berharga, serta rekan-rekan mahasiswa yang telah bertukar pikiran selama proses pengerjaan.</p>
                    <p class="text-justify indent">Penulis menyadari bahwa makalah ini masih jauh dari kesempurnaan, baik dari segi materi maupun sistematika penulisannya. Oleh karena itu, kritik dan saran yang membangun sangat kami harapkan demi perbaikan di masa mendatang. Akhir kata, semoga makalah ini dapat memberikan manfaat dan kontribusi positif bagi pengembangan ilmu pengetahuan, khususnya di bidang ${course}.</p>
                    <div class="right" style="margin-top: 50px;">
                      <p>Pamekasan, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                      <br><br>
                      <p><b>Penulis</b></p>
                    </div>
                  </div>
                `;

                // Pendahuluan
                content += `
                  <div class="page-break">
                    <h2>BAB I<br>PENDAHULUAN</h2>
                    <h3>A. Latar Belakang</h3>
                    ${generatedData.latarBelakang.map(p => `<p class="text-justify indent">${p}</p>`).join('')}
                    <h3>B. Rumusan Masalah</h3>
                    <ol>${generatedData.rumusanMasalah.map(r => `<li>${r}</li>`).join('')}</ol>
                    <h3>C. Tujuan Penulisan</h3>
                    <ol>${generatedData.tujuan.map(t => `<li>${t}</li>`).join('')}</ol>
                  </div>
                `;

                // Pembahasan
                generatedData.pembahasan.forEach((sub, idx) => {
                  content += `
                    <div class="page-break">
                      ${idx === 0 ? '<h2>BAB II<br>PEMBAHASAN</h2>' : ''}
                      <h3>${String.fromCharCode(65 + idx)}. ${sub.subJudul}</h3>
                      ${sub.poinPoin.map((poin, pIdx) => `
                        <div>
                          <p><b>${pIdx + 1}. ${poin.namaPoin}</b></p>
                          ${poin.isiParagraf.map(para => `<p class="text-justify indent">${para}</p>`).join('')}
                        </div>
                      `).join('')}
                    </div>
                  `;
                });

                // Penutup
                content += `
                  <div class="page-break">
                    <h2>BAB III<br>PENUTUP</h2>
                    <h3>A. Kesimpulan</h3>
                    ${generatedData.kesimpulan.map(p => `<p class="text-justify indent">${p}</p>`).join('')}
                    <h3>B. Saran</h3>
                    ${generatedData.saran.map(p => `<p class="text-justify indent">${p}</p>`).join('')}
                  </div>
                `;

                // Daftar Pustaka
                content += `
                  <div class="page-break">
                    <h2>DAFTAR PUSTAKA</h2>
                    ${generatedData.referensi.sort((a, b) => a.penulis.localeCompare(b.penulis)).map(ref => `
                      <p style="margin-left: 40px; text-indent: -40px;">${ref.penulis}. (${ref.tahun}). <i>${ref.judul}</i>. ${ref.penerbit}. Hal. ${ref.halamanKutipan}.</p>
                    `).join('')}
                  </div>
                `;

                const blob = new Blob(['\ufeff', header + content + footer], {
                  type: 'application/msword'
                });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `${title.substring(0, 30)}.doc`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md font-medium"
            >
              <Download className="w-4 h-4" />
              Download Word (.doc)
            </button>
            <button 
              onClick={() => window.print()}
              className="flex items-center gap-2 px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors shadow-md font-medium"
            >
              <Printer className="w-4 h-4" />
              Cetak / Save PDF
            </button>
          </div>
        </div>

        {/* A4 Document Container */}
        <div className="flex flex-col gap-10">
          {/* Page 1: Cover */}
          <div className="a4-page flex flex-col items-center justify-between text-center">
            <div className="w-full">
              <h1 className="text-2xl font-bold uppercase mb-2">MAKALAH</h1>
              <h2 className="text-xl font-bold uppercase px-10 leading-tight">{title}</h2>
            </div>

            <div className="my-12">
              <div className="w-40 h-40 border-4 border-black rounded-full flex items-center justify-center mx-auto mb-4">
                <GraduationCap className="w-20 h-20" />
              </div>
              <p className="text-lg font-medium italic">Diajukan untuk memenuhi tugas mata kuliah {course}</p>
            </div>

            <div className="w-full">
              <p className="font-bold mb-4">Disusun Oleh:</p>
              <div className="flex flex-col gap-2 mb-12">
                {authors.map(author => (
                  <p key={author.id} className="text-lg">
                    {author.name} ({author.nim})
                  </p>
                ))}
              </div>

              <div className="mt-12 font-bold uppercase text-xl">
                <p>DOSEN PENGAMPU:</p>
                <p>{lecturer}</p>
              </div>
            </div>

            <div className="mt-20 font-bold uppercase text-xl">
              <p>PROGRAM STUDI {course.split(' ')[0]}</p>
              <p>FAKULTAS TARBIYAH</p>
              <p>INSTITUT AGAMA ISLAM NEGERI MADURA</p>
              <p>{new Date().getFullYear()}</p>
            </div>
          </div>

          {/* Page 2: Kata Pengantar */}
          <div className="a4-page">
            <h2 className="text-xl font-bold text-center uppercase mb-10">KATA PENGANTAR</h2>
            <div className="text-justify flex flex-col gap-6">
              <p className="indent-10">
                Puji syukur kami panjatkan ke hadirat Allah SWT, yang telah melimpahkan rahmat, taufik, serta hidayah-Nya sehingga kami dapat menyelesaikan makalah yang berjudul "{title}" ini tepat pada waktunya. Makalah ini disusun guna memenuhi tugas akademik pada mata kuliah {course} di bawah bimbingan Bapak/Ibu {lecturer}.
              </p>
              <p className="indent-10">
                Kami menyadari sepenuhnya bahwa dalam proses penyusunan makalah ini, kami mendapatkan banyak bantuan, dukungan, serta bimbingan dari berbagai pihak. Oleh karena itu, kami menyampaikan ucapan terima kasih yang sebesar-besarnya kepada Bapak/Ibu {lecturer} selaku dosen pengampu yang telah memberikan arahan berharga, serta rekan-rekan mahasiswa yang telah bertukar pikiran selama proses pengerjaan.
              </p>
              <p className="indent-10">
                Penulis menyadari bahwa makalah ini masih jauh dari kesempurnaan, baik dari segi materi maupun sistematika penulisannya. Oleh karena itu, kritik dan saran yang membangun sangat kami harapkan demi perbaikan di masa mendatang. Akhir kata, semoga makalah ini dapat memberikan manfaat dan kontribusi positif bagi pengembangan ilmu pengetahuan, khususnya di bidang {course}.
              </p>
            </div>
            <div className="mt-20 flex flex-col items-end">
              <p>Pamekasan, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p className="mt-16 font-bold">Penulis</p>
            </div>
          </div>

          {/* Page 3: Daftar Isi */}
          <div className="a4-page">
            <h2 className="text-xl font-bold text-center uppercase mb-10">DAFTAR ISI</h2>
            <div className="flex flex-col gap-4 text-lg">
              <div className="flex justify-between items-end">
                <span className="font-bold">HALAMAN JUDUL</span>
                <div className="flex-grow border-b border-dotted border-black mx-2 mb-1"></div>
                <span>i</span>
              </div>
              <div className="flex justify-between items-end">
                <span className="font-bold">KATA PENGANTAR</span>
                <div className="flex-grow border-b border-dotted border-black mx-2 mb-1"></div>
                <span>ii</span>
              </div>
              <div className="flex justify-between items-end">
                <span className="font-bold">DAFTAR ISI</span>
                <div className="flex-grow border-b border-dotted border-black mx-2 mb-1"></div>
                <span>iii</span>
              </div>
              
              <div className="mt-4">
                <p className="font-bold">BAB I PENDAHULUAN</p>
                <div className="ml-8 flex flex-col gap-2 mt-2">
                  <div className="flex justify-between items-end">
                    <span>A. Latar Belakang</span>
                    <div className="flex-grow border-b border-dotted border-black mx-2 mb-1"></div>
                    <span>1</span>
                  </div>
                  <div className="flex justify-between items-end">
                    <span>B. Rumusan Masalah</span>
                    <div className="flex-grow border-b border-dotted border-black mx-2 mb-1"></div>
                    <span>3</span>
                  </div>
                  <div className="flex justify-between items-end">
                    <span>C. Tujuan Penulisan</span>
                    <div className="flex-grow border-b border-dotted border-black mx-2 mb-1"></div>
                    <span>3</span>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <p className="font-bold">BAB II PEMBAHASAN</p>
                <div className="ml-8 flex flex-col gap-2 mt-2">
                  {generatedData.pembahasan.map((sub, idx) => (
                    <div key={idx} className="flex justify-between items-end">
                      <span>{String.fromCharCode(65 + idx)}. {sub.subJudul}</span>
                      <div className="flex-grow border-b border-dotted border-black mx-2 mb-1"></div>
                      <span>{4 + (idx * 2)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <p className="font-bold">BAB III PENUTUP</p>
                <div className="ml-8 flex flex-col gap-2 mt-2">
                  <div className="flex justify-between items-end">
                    <span>A. Kesimpulan</span>
                    <div className="flex-grow border-b border-dotted border-black mx-2 mb-1"></div>
                    <span>9</span>
                  </div>
                  <div className="flex justify-between items-end">
                    <span>B. Saran</span>
                    <div className="flex-grow border-b border-dotted border-black mx-2 mb-1"></div>
                    <span>10</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex justify-between items-end">
                <span className="font-bold">DAFTAR PUSTAKA</span>
                <div className="flex-grow border-b border-dotted border-black mx-2 mb-1"></div>
                <span>11</span>
              </div>
              <div className="flex justify-between items-end">
                <span className="font-bold">LAMPIRAN</span>
                <div className="flex-grow border-b border-dotted border-black mx-2 mb-1"></div>
                <span>12</span>
              </div>
            </div>
          </div>

          {/* Page 4: BAB I */}
          <div className="a4-page">
            <h2 className="text-xl font-bold text-center uppercase mb-2">BAB I</h2>
            <h2 className="text-xl font-bold text-center uppercase mb-10">PENDAHULUAN</h2>
            
            <div className="mb-8">
              <h3 className="font-bold mb-4">A. Latar Belakang</h3>
              <div className="text-justify flex flex-col gap-4">
                {generatedData.latarBelakang.map((p, i) => (
                  <p key={i} className="indent-10">{p}</p>
                ))}
              </div>
            </div>

            <div className="mb-8">
              <h3 className="font-bold mb-4">B. Rumusan Masalah</h3>
              <ol className="list-decimal ml-14 flex flex-col gap-2">
                {generatedData.rumusanMasalah.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ol>
            </div>

            <div>
              <h3 className="font-bold mb-4">C. Tujuan Penulisan</h3>
              <ol className="list-decimal ml-14 flex flex-col gap-2">
                {generatedData.tujuan.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ol>
            </div>
          </div>

          {/* Pages: BAB II Pembahasan */}
          {generatedData.pembahasan.map((sub, idx) => (
            <div key={idx} className="a4-page">
              {idx === 0 && (
                <>
                  <h2 className="text-xl font-bold text-center uppercase mb-2">BAB II</h2>
                  <h2 className="text-xl font-bold text-center uppercase mb-10">PEMBAHASAN</h2>
                </>
              )}
              <div className="mb-8">
                <h3 className="font-bold mb-6">{String.fromCharCode(65 + idx)}. {sub.subJudul}</h3>
                <div className="flex flex-col gap-8">
                  {sub.poinPoin.map((poin, pIdx) => (
                    <div key={pIdx}>
                      <h4 className="font-bold mb-4 ml-4">{pIdx + 1}. {poin.namaPoin}</h4>
                      <div className="text-justify flex flex-col gap-4 ml-4">
                        {poin.isiParagraf.map((para, paraIdx) => (
                          <p key={paraIdx} className="indent-10">{para}</p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}

          {/* Page: BAB III Penutup */}
          <div className="a4-page">
            <h2 className="text-xl font-bold text-center uppercase mb-2">BAB III</h2>
            <h2 className="text-xl font-bold text-center uppercase mb-10">PENUTUP</h2>
            
            <div className="mb-8">
              <h3 className="font-bold mb-4">A. Kesimpulan</h3>
              <div className="text-justify flex flex-col gap-4">
                {generatedData.kesimpulan.map((p, i) => (
                  <p key={i} className="indent-10">{p}</p>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-bold mb-4">B. Saran</h3>
              <div className="text-justify flex flex-col gap-4">
                {generatedData.saran.map((p, i) => (
                  <p key={i} className="indent-10">{p}</p>
                ))}
              </div>
            </div>
          </div>

          {/* Page: Daftar Pustaka */}
          <div className="a4-page">
            <h2 className="text-xl font-bold text-center uppercase mb-10">DAFTAR PUSTAKA</h2>
            <div className="flex flex-col gap-4">
              {generatedData.referensi.sort((a, b) => a.penulis.localeCompare(b.penulis)).map((ref, i) => (
                <p key={i} className="pl-10 -indent-10 text-justify">
                  {ref.penulis}. ({ref.tahun}). <i>{ref.judul}</i>. {ref.penerbit}. Hal. {ref.halamanKutipan}.
                </p>
              ))}
            </div>
          </div>

          {/* Page: Lampiran */}
          <div className="a4-page">
            <h2 className="text-xl font-bold text-center uppercase mb-10">LAMPIRAN: DATA REFERENSI</h2>
            <table className="w-full border-collapse border border-black text-sm">
              <thead>
                <tr className="bg-neutral-100">
                  <th className="border border-black p-2 w-10">No</th>
                  <th className="border border-black p-2">Nama & Tahun</th>
                  <th className="border border-black p-2">Judul Referensi</th>
                  <th className="border border-black p-2 w-20">Hal.</th>
                  <th className="border border-black p-2">Link Akses</th>
                </tr>
              </thead>
              <tbody>
                {generatedData.referensi.map((ref, i) => (
                  <tr key={i}>
                    <td className="border border-black p-2 text-center">{i + 1}</td>
                    <td className="border border-black p-2">{ref.penulis} ({ref.tahun})</td>
                    <td className="border border-black p-2">{ref.judul}</td>
                    <td className="border border-black p-2 text-center">{ref.halamanKutipan}</td>
                    <td className="border border-black p-2 text-blue-600 break-all">
                      <a href={ref.link} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        Buka Google Scholar
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <style>{`
          .a4-page {
            width: 210mm;
            min-height: 297mm;
            padding: 2cm 2.5cm;
            margin: 10mm auto;
            background: white;
            box-shadow: 0 0 15px rgba(0,0,0,0.1);
            font-family: 'Times New Roman', Times, serif;
            color: black;
            line-height: 1.5;
            font-size: 12pt;
          }
          @media print {
            body { margin: 0; background: none; }
            .a4-page { 
              margin: 0; 
              box-shadow: none; 
              page-break-after: always;
              width: 100%;
              height: 100%;
            }
            .no-print { display: none; }
          }
          .indent-10 {
            text-indent: 1cm;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 font-sans text-neutral-900">
      {/* Header */}
      <header className="bg-white border-b border-neutral-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2 rounded-lg">
              <FileText className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">AutoMakalah <span className="text-emerald-600">Generator</span></h1>
          </div>
          <div className="flex items-center gap-4 text-sm font-medium text-neutral-500">
            <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Akademis</span>
            <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Cepat</span>
            <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Akurat</span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto py-12 px-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-xl border border-neutral-200 overflow-hidden"
        >
          {/* Form Header */}
          <div className="bg-neutral-900 p-8 text-white">
            <h2 className="text-2xl font-bold mb-2">Konfigurasi Makalah</h2>
            <p className="text-neutral-400">Lengkapi detail tugas Anda untuk men-generate draf makalah berkualitas tinggi.</p>
          </div>

          <div className="p-8 space-y-10">
            {/* Basic Info */}
            <section className="space-y-6">
              <div className="flex items-center gap-2 text-emerald-600 font-bold uppercase text-xs tracking-widest">
                <Settings className="w-4 h-4" />
                Informasi Dasar
              </div>
              
              <div className="grid gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-neutral-700">Judul Makalah</label>
                  <textarea 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Analisis Dampak Transformasi Digital terhadap Etika Komunikasi Mahasiswa..."
                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all min-h-[100px] bg-neutral-50"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-neutral-700">Mata Kuliah</label>
                    <div className="relative">
                      <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                      <input 
                        type="text"
                        value={course}
                        onChange={(e) => setCourse(e.target.value)}
                        placeholder="Contoh: Sosiologi Komunikasi"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all bg-neutral-50"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-neutral-700">Dosen Pengampu</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                      <input 
                        type="text"
                        value={lecturer}
                        onChange={(e) => setLecturer(e.target.value)}
                        placeholder="Contoh: Dr. Ahmad Fauzi, M.Si."
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all bg-neutral-50"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Authors */}
            <section className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-600 font-bold uppercase text-xs tracking-widest">
                  <User className="w-4 h-4" />
                  Daftar Penulis
                </div>
                <button 
                  onClick={addAuthor}
                  className="text-sm text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Tambah Penulis
                </button>
              </div>

              <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                  {authors.map((author, index) => (
                    <motion.div 
                      key={author.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="flex gap-4 items-start"
                    >
                      <div className="flex-grow grid md:grid-cols-2 gap-4 bg-neutral-50 p-4 rounded-xl border border-neutral-100">
                        <input 
                          type="text"
                          value={author.name}
                          onChange={(e) => updateAuthor(author.id, 'name', e.target.value)}
                          placeholder={`Nama Penulis ${index + 1}`}
                          className="w-full px-4 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-emerald-500 bg-white"
                        />
                        <input 
                          type="text"
                          value={author.nim}
                          onChange={(e) => updateAuthor(author.id, 'nim', e.target.value)}
                          placeholder="NIM / ID Mahasiswa"
                          className="w-full px-4 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-emerald-500 bg-white"
                        />
                      </div>
                      <button 
                        onClick={() => removeAuthor(author.id)}
                        disabled={authors.length === 1}
                        className="mt-4 p-2 text-neutral-400 hover:text-red-500 disabled:opacity-30 transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </section>

            {/* Problem Formulation */}
            <section className="space-y-6">
              <div className="flex items-center gap-2 text-emerald-600 font-bold uppercase text-xs tracking-widest">
                <AlertCircle className="w-4 h-4" />
                Rumusan Masalah
              </div>

              <div className="flex gap-2 p-1 bg-neutral-100 rounded-xl w-fit">
                <button 
                  onClick={() => setProblemMode('auto')}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${problemMode === 'auto' ? 'bg-white shadow-sm text-emerald-600' : 'text-neutral-500 hover:text-neutral-700'}`}
                >
                  Otomatis AI
                </button>
                <button 
                  onClick={() => setProblemMode('manual')}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${problemMode === 'manual' ? 'bg-white shadow-sm text-emerald-600' : 'text-neutral-500 hover:text-neutral-700'}`}
                >
                  Input Manual
                </button>
              </div>

              {problemMode === 'auto' ? (
                <div className="flex items-center gap-4 bg-neutral-50 p-6 rounded-xl border border-neutral-100">
                  <span className="text-sm font-medium text-neutral-600">Jumlah Rumusan Masalah:</span>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(num => (
                      <button 
                        key={num}
                        onClick={() => setAutoProblemCount(num)}
                        className={`w-10 h-10 rounded-lg font-bold transition-all ${autoProblemCount === num ? 'bg-emerald-600 text-white' : 'bg-white border border-neutral-200 text-neutral-600 hover:border-emerald-300'}`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <AnimatePresence mode="popLayout">
                    {manualProblems.map((problem, index) => (
                      <motion.div 
                        key={problem.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex gap-4"
                      >
                        <div className="flex-grow relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400 font-bold">{index + 1}.</span>
                          <input 
                            type="text"
                            value={problem.text}
                            onChange={(e) => updateProblem(problem.id, e.target.value)}
                            placeholder="Masukkan pertanyaan penelitian..."
                            className="w-full pl-10 pr-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-emerald-500 bg-neutral-50"
                          />
                        </div>
                        <button 
                          onClick={() => removeProblem(problem.id)}
                          disabled={manualProblems.length === 1}
                          className="p-2 text-neutral-400 hover:text-red-500 disabled:opacity-30"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  <button 
                    onClick={addProblem}
                    className="text-sm text-emerald-600 font-bold flex items-center gap-1 hover:underline"
                  >
                    <Plus className="w-4 h-4" /> Tambah Rumusan
                  </button>
                </div>
              )}
            </section>

            {/* References */}
            <section className="space-y-6">
              <div className="flex items-center gap-2 text-emerald-600 font-bold uppercase text-xs tracking-widest">
                <BookOpen className="w-4 h-4" />
                Target Referensi
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-neutral-50 p-6 rounded-2xl border border-neutral-100 flex flex-col gap-4">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-neutral-700">Jumlah Buku</span>
                    <span className="text-2xl font-black text-emerald-600">{numBooks}</span>
                  </div>
                  <input 
                    type="range" 
                    min="1" 
                    max="10" 
                    value={numBooks}
                    onChange={(e) => setNumBooks(parseInt(e.target.value))}
                    className="w-full accent-emerald-600"
                  />
                </div>
                <div className="bg-neutral-50 p-6 rounded-2xl border border-neutral-100 flex flex-col gap-4">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-neutral-700">Jumlah Jurnal</span>
                    <span className="text-2xl font-black text-emerald-600">{numJournals}</span>
                  </div>
                  <input 
                    type="range" 
                    min="1" 
                    max="15" 
                    value={numJournals}
                    onChange={(e) => setNumJournals(parseInt(e.target.value))}
                    className="w-full accent-emerald-600"
                  />
                </div>
              </div>
            </section>

            {/* Error Display */}
            {error && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-4 bg-red-50 border border-red-100 rounded-xl flex gap-3 text-red-700"
              >
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p className="text-sm font-medium">{error}</p>
              </motion.div>
            )}

            {/* Action Button */}
            <div className="pt-6">
              <button 
                onClick={generateMakalah}
                disabled={loading}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-neutral-300 text-white rounded-2xl font-bold text-lg shadow-lg shadow-emerald-200 transition-all flex items-center justify-center gap-3"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    <span>{loadingStep}</span>
                  </>
                ) : (
                  <>
                    <Download className="w-6 h-6" />
                    <span>Buat Makalah Sekarang</span>
                  </>
                )}
              </button>
              <p className="text-center text-xs text-neutral-400 mt-4">
                Proses ini memakan waktu sekitar 1-2 menit karena AI sedang menyusun 3000+ kata.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Footer Info */}
        <div className="mt-12 text-center text-neutral-400 text-sm">
          <p>© {new Date().getFullYear()} AutoMakalah Generator - Akademik & Profesional</p>
          <p>Ditenagai oleh Gemini 2.5 Flash & Google Search Grounding</p>
        </div>
      </main>
    </div>
  );
}
