import React, { useMemo, useRef, useState } from "react";
import { Bot, Eye, FileText, Image as ImageIcon, Loader2, Search, Trash2, Upload } from "lucide-react";
import { useHospital } from "../context/HospitalContext";
import { getTodayISO } from "../data/seedData";
import { MedicalDocument } from "../types/hospital";
import { ConfirmDialog, Modal } from "../components/ui/MotionPrimitives";

const CATEGORIES: MedicalDocument["category"][] = [
  "Insurance Form",
  "Discharge Summary",
  "Lab Order Receipt",
  "Referral Letter",
  "Billing Record",
  "Consent Form",
];

export const DocumentsPage: React.FC = () => {
  const { documents, patients, addDocument, updateDocument, deleteDocument, addToast, logActivity } =
    useHospital();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [previewDoc, setPreviewDoc] = useState<MedicalDocument | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MedicalDocument | null>(null);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);

  const [uploadCategory, setUploadCategory] = useState<MedicalDocument["category"]>("Insurance Form");
  const [uploadPatientId, setUploadPatientId] = useState(patients[0]?.id || "");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fileCacheRef = useRef<Map<string, string>>(new Map());

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((doc) => {
      const matchQ =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q) ||
        (doc.patientName || "").toLowerCase().includes(q) ||
        (doc.extractedText || "").toLowerCase().includes(q);
      const matchCat = categoryFilter === "All" || doc.category === categoryFilter;
      return matchQ && matchCat;
    });
  }, [categoryFilter, documents, search]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      addToast({ type: "error", title: "File too large", description: "Please upload PDF or image files under 6 MB." });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const patient = patients.find((p) => p.id === uploadPatientId);
      const created = addDocument({
        title: file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
        fileName: file.name,
        mimeType: file.type || "application/pdf",
        sizeBytes: file.size,
        category: uploadCategory,
        patientId: patient?.id,
        patientName: patient?.fullName,
        uploadedAt: getTodayISO(),
        previewDataUrl: dataUrl,
      });
      if (dataUrl) fileCacheRef.current.set(created.id, dataUrl);
      setPreviewDoc(created);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleAnalyzeDocument = async (doc: MedicalDocument) => {
    setAnalyzingId(doc.id);
    try {
      const base64Data = fileCacheRef.current.get(doc.id) || doc.previewDataUrl;
      const bodyPayload = base64Data
        ? { fileName: doc.fileName, mimeType: doc.mimeType, base64Data }
        : { fileName: doc.fileName, sampleText: doc.extractedText || `${doc.title}\nCategory: ${doc.category}` };

      const res = await fetch("/api/ai/analyze-document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload),
      });

      const data = await res.json();
      if (!res.ok) {
        addToast({
          type: "warning",
          title: "AI OCR unavailable",
          description: data.error || "Could not analyze this document.",
        });
        return;
      }

      const updated: MedicalDocument = {
        ...doc,
        extractedText: data.extractedText || doc.extractedText,
        aiSummary: data.administrativeSummary || doc.aiSummary,
        keyEntities: Array.isArray(data.keyEntities) ? data.keyEntities : doc.keyEntities,
        suggestedActions: Array.isArray(data.suggestedActions)
          ? data.suggestedActions
          : doc.suggestedActions,
      };
      updateDocument(updated);
      if (previewDoc?.id === doc.id) setPreviewDoc(updated);
      logActivity(`Ran Gemini OCR & administrative summary on ${doc.fileName}`, "AI");
      addToast({ type: "success", title: "OCR & AI summary complete", description: doc.fileName });
    } catch {
      addToast({ type: "error", title: "Network error", description: "Failed to contact OCR endpoint." });
    } finally {
      setAnalyzingId(null);
    }
  };

  const formatBytes = (bytes: number) =>
    bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1D37] dark:text-white">
            Medical Document Management
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Upload PDFs or images, preview records, extract OCR text, and generate administrative AI summaries.
          </p>
        </div>
      </div>

      {/* Administrative Safety Notice */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-[#0C1D33] px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
        <strong className="text-[#0A1D37] dark:text-white">Administrative Scope:</strong> AI document processing
        assists solely with OCR extraction, categorization, and administrative workflow summaries. It does not
        diagnose patients or recommend medical treatment.
      </div>

      {/* Upload Drop Panel */}
      <div className="surface-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Category</label>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value as MedicalDocument["category"])}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-xs font-medium"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Assign Patient</label>
            <select
              value={uploadPatientId}
              onChange={(e) => setUploadPatientId(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-xs font-medium"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.id})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp,text/plain"
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0A1D37] to-[#1D5B9B] dark:from-[#1D5B9B] dark:to-[#0D9488] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            Upload PDF or Image
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="surface-card rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents, patients, or extracted OCR text..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FB] dark:bg-[#0D213B] py-2 pl-9 pr-3 text-sm focus:border-[#1D5B9B] focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Document Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((doc) => {
          const isImage = doc.mimeType.startsWith("image/");
          const isAnalyzing = analyzingId === doc.id;
          return (
            <div key={doc.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-[#1D5B9B] dark:text-teal-400">
                    {isImage ? <ImageIcon className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {doc.category} · {doc.uploadedAt}
                    </p>
                    <h3 className="mt-0.5 text-sm font-semibold text-[#0A1D37] dark:text-white leading-snug line-clamp-2">
                      {doc.title}
                    </h3>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                      {doc.fileName} · {formatBytes(doc.sizeBytes)}
                    </p>
                  </div>
                </div>

                {doc.patientName && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Patient: <span className="font-medium">{doc.patientName}</span>{" "}
                    <span className="font-mono text-slate-400">({doc.patientId})</span>
                  </p>
                )}

                {doc.aiSummary && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-2.5 line-clamp-3">
                    {doc.aiSummary}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPreviewDoc(doc)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F7FB] dark:bg-[#102744] px-3 py-1.5 text-xs font-medium text-[#1D5B9B] dark:text-teal-300 hover:bg-slate-200/70"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </button>
                  <button
                    onClick={() => void handleAnalyzeDocument(doc)}
                    disabled={isAnalyzing}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-60"
                  >
                    {isAnalyzing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Bot className="h-3.5 w-3.5" />
                    )}
                    {isAnalyzing ? "Extracting..." : "AI OCR"}
                  </button>
                </div>
                <button
                  onClick={() => setDeleteTarget(doc)}
                  aria-label={`Delete ${doc.title}`}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Preview & OCR Drawer Modal */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title || "Document Preview"}
        subtitle={
          previewDoc
            ? `${previewDoc.fileName} · ${previewDoc.category}${previewDoc.patientName ? ` · ${previewDoc.patientName}` : ""}`
            : ""
        }
        maxWidth="max-w-3xl"
      >
        {previewDoc && (
          <div className="space-y-5">
            {/* Visual Preview if uploaded */}
            {previewDoc.previewDataUrl && previewDoc.mimeType.startsWith("image/") && (
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <img
                  src={previewDoc.previewDataUrl}
                  alt={previewDoc.title}
                  className="max-h-[300px] w-full object-contain"
                />
              </div>
            )}
            {previewDoc.previewDataUrl && previewDoc.mimeType === "application/pdf" && (
              <iframe
                src={previewDoc.previewDataUrl}
                title={previewDoc.title}
                className="h-[280px] w-full rounded-xl border border-slate-200 dark:border-slate-700"
              />
            )}

            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                {previewDoc.isSample ? "Sample administrative document record" : "Uploaded file"}
              </span>
              <button
                onClick={() => void handleAnalyzeDocument(previewDoc)}
                disabled={analyzingId === previewDoc.id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                {analyzingId === previewDoc.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Bot className="h-3.5 w-3.5" />
                )}
                {analyzingId === previewDoc.id ? "Running Gemini OCR..." : "Run Gemini OCR & Summary"}
              </button>
            </div>

            {previewDoc.aiSummary && (
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <h4 className="text-xs font-semibold text-[#1D5B9B] dark:text-teal-400 mb-1">
                  Administrative AI Summary
                </h4>
                <p className="text-sm text-[#0A1D37] dark:text-slate-100 leading-relaxed">
                  {previewDoc.aiSummary}
                </p>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Administrative summary only. Does not diagnose patients or recommend treatment.
                </p>
              </div>
            )}

            {previewDoc.keyEntities && previewDoc.keyEntities.length > 0 && (
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <h4 className="text-xs font-semibold text-slate-500 mb-1.5">Extracted Key Entities</h4>
                <p className="font-mono text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  {previewDoc.keyEntities.join("  ·  ")}
                </p>
              </div>
            )}

            {previewDoc.suggestedActions && previewDoc.suggestedActions.length > 0 && (
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <h4 className="text-xs font-semibold text-slate-500 mb-1.5">
                  Suggested Administrative Actions
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700 dark:text-slate-200">
                  {previewDoc.suggestedActions.map((act, i) => (
                    <li key={i}>{act}</li>
                  ))}
                </ul>
              </div>
            )}

            {previewDoc.extractedText && (
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <h4 className="text-xs font-semibold text-slate-500 mb-1.5">Extracted OCR Text</h4>
                <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 dark:bg-[#081526] border border-slate-200/80 dark:border-slate-800 p-4 font-mono text-xs text-slate-700 dark:text-slate-200 max-h-[240px] overflow-y-auto">
                  {previewDoc.extractedText}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteDocument(deleteTarget.id)}
        title="Delete Document"
        description={`Remove "${deleteTarget?.title}" from the document repository?`}
        confirmLabel="Delete Document"
      />
    </div>
  );
};
