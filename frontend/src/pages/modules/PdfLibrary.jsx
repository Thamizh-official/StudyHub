import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import {
  BookOpen, Upload, Download, Eye, Trash2, X, FileText,
  Calendar, AlertCircle, FileCheck, CheckCircle
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/pdf';

const PdfLibrary = () => {
  const { token } = useAuth();

  const [pdfs, setPdfs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Form States
  const [subject, setSubject] = useState('');
  const [year, setYear] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  // Active Preview PDF State
  const [previewPdf, setPreviewPdf] = useState(null);

  // Fetch PDFs
  const fetchPdfs = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to retrieve PDF library catalog');
      const json = await res.json();
      setPdfs(json.data || []);
      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-pdfs');
      if (stored) {
        setPdfs(JSON.parse(stored));
      } else {
        const initialMock = [
          {
            _id: 'mock-p1',
            filename: 'Advanced Algorithms Lecture 3.pdf',
            subject: 'Computer Science',
            year: 2026,
            fileUrl: '/uploads/mock-sample.pdf',
            createdAt: new Date().toISOString(),
          },
          {
            _id: 'mock-p2',
            filename: 'Operating Systems Midterm 2025.pdf',
            subject: 'Operating Systems',
            year: 2025,
            fileUrl: '/uploads/mock-sample.pdf',
            createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
          },
        ];
        setPdfs(initialMock);
        localStorage.setItem('studyhub-mock-pdfs', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading cached PDF library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchPdfs();
    }
  }, [token]);

  // Handle File Input Change
  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    setUploadError('');
    setUploadSuccess('');

    if (selectedFile) {
      if (selectedFile.type !== 'application/pdf') {
        setUploadError('Only PDF files are allowed.');
        setFile(null);
        return;
      }
      if (selectedFile.size > 10 * 1024 * 1024) {
        setUploadError('File size must be less than 10MB.');
        setFile(null);
        return;
      }
      setFile(selectedFile);
    }
  };

  // Handle Upload Submission
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setUploadError('');
    setUploadSuccess('');

    if (!subject || !year || !file) {
      setUploadError('Please fill out all fields and select a PDF file.');
      return;
    }

    if (isOfflineMode) {
      // Offline fallback: save metadata locally
      const mockPdf = {
        _id: `mock-p-${Date.now()}`,
        filename: file.name,
        subject: subject.trim(),
        year: parseInt(year),
        fileUrl: '#', // Simulate file url
        createdAt: new Date().toISOString(),
      };
      
      const updated = [mockPdf, ...pdfs];
      setPdfs(updated);
      localStorage.setItem('studyhub-mock-pdfs', JSON.stringify(updated));
      
      setUploadSuccess('File cataloged offline successfully!');
      resetForm();
    } else {
      // Online Multer upload
      const formData = new FormData();
      formData.append('subject', subject.trim());
      formData.append('year', year);
      formData.append('file', file);

      try {
        setUploading(true);
        const res = await fetch(`${API_URL}/upload`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        const json = await res.json();
        if (res.ok && json.success) {
          setPdfs([json.data, ...pdfs]);
          setUploadSuccess('PDF uploaded successfully!');
          resetForm();
        } else {
          setUploadError(json.error || 'Failed to upload PDF document');
        }
      } catch (err) {
        setUploadError('Connection error. File upload failed.');
      } finally {
        setUploading(false);
      }
    }
  };

  // Handle Delete PDF
  const handleDeletePdf = async (id) => {
    if (!window.confirm('Are you sure you want to remove this document?')) return;

    if (isOfflineMode || id.startsWith('mock-')) {
      const updated = pdfs.filter((p) => p._id !== id);
      setPdfs(updated);
      localStorage.setItem('studyhub-mock-pdfs', JSON.stringify(updated));
    } else {
      try {
        const res = await fetch(`${API_URL}/${id}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const json = await res.json();
        if (json.success) {
          setPdfs(pdfs.filter((p) => p._id !== id));
          toast.success('Document deleted successfully.');
        } else {
          toast.error('Failed to delete document from database.');
        }
      } catch (err) {
        toast.error('Connection error. Failed to delete.');
      }
    }
  };

  const resetForm = () => {
    setSubject('');
    setYear('');
    setFile(null);
    // Reset file input element
    const fileInput = document.getElementById('pdf-file-input');
    if (fileInput) fileInput.value = '';
  };

  // Group PDFs by Subject
  const getGroupedPdfs = () => {
    const grouped = {};
    pdfs.forEach((pdf) => {
      if (!grouped[pdf.subject]) {
        grouped[pdf.subject] = [];
      }
      grouped[pdf.subject].push(pdf);
    });
    return grouped;
  };

  const groupedPdfs = getGroupedPdfs();

  return (
    <div className="space-y-8 py-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <BookOpen className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">PDF & Question Paper Library</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Upload syllabus PDFs and past papers to preview or download.</p>
          </div>
        </div>

        {isOfflineMode && (
          <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-xl text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Active
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Upload Form Column */}
        <div className="lg:col-span-1 p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-md">
          <h2 className="text-lg font-bold mb-5 flex items-center space-x-2">
            <Upload className="h-5 w-5 text-primary-500" />
            <span>Upload Document</span>
          </h2>

          <form onSubmit={handleUploadSubmit} className="space-y-5">
            {uploadError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {uploadSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-355 rounded-xl text-xs flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 flex-shrink-0" />
                <span>{uploadSuccess}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="subject" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Subject/Course <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Computer Science"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all duration-300 text-sm focus:outline-none text-slate-800 dark:text-slate-100"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="year" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Academic Year <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                id="year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="e.g. 2026"
                min="1900"
                max="2100"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all duration-300 text-sm focus:outline-none text-slate-800 dark:text-slate-100"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pdf-file-input" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Select PDF File <span className="text-red-500">*</span>
              </label>
              <input
                type="file"
                id="pdf-file-input"
                onChange={handleFileChange}
                accept="application/pdf"
                className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 file:cursor-pointer"
                required
              />
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="w-full py-3 bg-gradient-to-r from-primary-600 to-indigo-650 hover:from-primary-700 hover:to-indigo-755 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50"
            >
              {uploading ? (
                <div className="animate-spin rounded-full h-4.5 w-4.5 border-b-2 border-white"></div>
              ) : (
                <>
                  <Upload className="h-4.5 w-4.5" />
                  <span>Upload PDF</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Grouped Library List Column */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-lg font-bold flex items-center space-x-2">
            <FileText className="h-5 w-5 text-indigo-500" />
            <span>Library Catalog</span>
          </h2>

          {loading ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm animate-pulse">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
              <p className="mt-4 text-slate-500 text-sm">Opening catalog file systems...</p>
            </div>
          ) : pdfs.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4">
              <BookOpen className="h-10 w-10 text-slate-350 dark:text-slate-700 mx-auto" />
              <div>
                <p className="font-bold text-slate-700 dark:text-slate-300">Your library is empty</p>
                <p className="text-slate-500 dark:text-slate-450 text-xs mt-0.5">Upload a study syllabus or questionnaire to populate files.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6 max-h-[580px] overflow-y-auto pr-1">
              {Object.keys(groupedPdfs).map((subjName) => (
                <div key={subjName} className="space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-550 border-b border-slate-250/20 pb-1.5">
                    {subjName} ({groupedPdfs[subjName].length} files)
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {groupedPdfs[subjName].map((pdf) => (
                      <div
                        key={pdf._id}
                        className="p-4 bg-white dark:bg-slate-900 border border-slate-200/55 dark:border-slate-800/55 rounded-2xl shadow-sm flex flex-col justify-between space-y-4 hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center space-x-1.5 text-slate-500 dark:text-slate-400 text-xs">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>Year {pdf.year}</span>
                          </div>
                          <h4 className="font-bold text-xs text-slate-800 dark:text-slate-150 leading-relaxed line-clamp-2">
                            {pdf.filename}
                          </h4>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-3">
                          <div className="flex items-center space-x-1">
                            {pdf.fileUrl !== '#' && (
                              <>
                                <button
                                  onClick={() => setPreviewPdf(pdf)}
                                  className="p-2 text-slate-500 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-950/20 rounded-xl transition-all cursor-pointer"
                                  title="Preview Document"
                                >
                                  <Eye className="h-4 w-4" />
                                </button>
                                <a
                                  href={`http://localhost:5000${pdf.fileUrl}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  download={pdf.filename}
                                  className="p-2 text-slate-500 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded-xl transition-all"
                                  title="Download Document"
                                >
                                  <Download className="h-4 w-4" />
                                </a>
                              </>
                            )}
                          </div>

                          <button
                            onClick={() => handleDeletePdf(pdf._id)}
                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all cursor-pointer"
                            title="Delete Document"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* PDF Native iframe Preview Modal */}
      {previewPdf && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden shadow-2xl relative animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-850 dark:text-slate-100 truncate max-w-md sm:max-w-xl">
                  {previewPdf.filename}
                </h3>
                <p className="text-[10px] text-slate-500 mt-0.5">{previewPdf.subject} &bull; {previewPdf.year}</p>
              </div>
              <button
                onClick={() => setPreviewPdf(null)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-205 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body: Embedded PDF view */}
            <div className="flex-grow bg-slate-100 dark:bg-slate-950 p-4">
              <iframe
                src={`http://localhost:5000${previewPdf.fileUrl}`}
                className="w-full h-full rounded-2xl border border-slate-200 dark:border-slate-800"
                title="PDF Previewer Frame"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PdfLibrary;
