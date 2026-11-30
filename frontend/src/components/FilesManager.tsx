import {
  ExternalLink,
  FileText,
  FolderOpen,
  Presentation,
  RefreshCw,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { API_BASE_URL, api } from "../services/api";
import type { UploadedFileItem } from "../types/api";

const ACCEPTED_EXTENSIONS = ".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.csv,.xlsx";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FilesManager() {
  const [files, setFiles] = useState<UploadedFileItem[]>([]);
  const [openLocalEnabled, setOpenLocalEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const loadFiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listFiles();
      setFiles(res.files);
      setOpenLocalEnabled(res.open_local_enabled);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load uploaded files.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    setNotice(null);
    try {
      const uploaded = await api.uploadFile(file);
      setNotice(`Uploaded "${uploaded.original_name}" (${uploaded.file_type}).`);
      await loadFiles();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const handleOpenDesktop = async (item: UploadedFileItem) => {
    setOpeningId(item.id);
    setError(null);
    setNotice(null);
    try {
      await api.openLocalFile(item.saved_as);
      setNotice(`Opened "${item.original_name}" in desktop application.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not open file in desktop app."
      );
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#122B1E]">
            Documents &amp; Slides Manager
          </h2>
          <p className="mt-0.5 text-xs text-[#4A6355]">
            Upload reports (.pdf, .docx) or presentation slides (.ppt, .pptx).
            Uploaded files are served directly by FastAPI at{" "}
            <code className="rounded bg-[#EDF3EA] px-1 py-0.5 text-[11px]">
              /uploads/&lt;filename&gt;
            </code>{" "}
            even when Vite is stopped.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadFiles()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7E4D1] bg-[#F7F9F5] px-3 py-2 text-xs font-semibold text-[#122B1E] transition-colors hover:bg-[#E7F0E3] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B6B43] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#145333]">
            <Upload className="h-3.5 w-3.5" />
            {uploading ? "Uploading..." : "Upload Document / Slide"}
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED_EXTENSIONS}
              disabled={uploading}
              onChange={(e) => void handleUpload(e.target.files?.[0])}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-6 text-center text-xs text-[#4A6355]">
          Loading uploaded documents and slides...
        </div>
      ) : files.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#C7D8C0] bg-[#F7F9F5] p-6 text-center text-xs text-[#4A6355]">
          No documents or slides uploaded yet. Upload a report or slide deck above
          to access it directly from FastAPI.
        </div>
      ) : (
        <div className="divide-y divide-[#E5EDE1] rounded-xl border border-[#E5EDE1]">
          {files.map((file) => {
            const isSlide = file.file_type === "slide";
            const directUrl = `${API_BASE_URL}${file.url}`;
            return (
              <div
                key={file.id + file.saved_as}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isSlide
                        ? "bg-amber-50 text-amber-700"
                        : "bg-[#EDF3EA] text-[#1B6B43]"
                    }`}
                  >
                    {isSlide ? (
                      <Presentation className="h-4 w-4" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[#122B1E]">
                        {file.original_name}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          isSlide
                            ? "bg-amber-100 text-amber-800"
                            : "bg-[#E7F0E3] text-[#1B6B43]"
                        }`}
                      >
                        {file.file_type}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-[#4A6355]">
                      {formatBytes(file.size_bytes)} · Direct URL:{" "}
                      <span className="font-mono">{file.url}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={directUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D7E4D1] bg-[#F7F9F5] px-2.5 py-1.5 text-xs font-semibold text-[#1B6B43] transition-colors hover:bg-[#E7F0E3]"
                  >
                    Open Direct
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  {openLocalEnabled && (
                    <button
                      type="button"
                      onClick={() => void handleOpenDesktop(file)}
                      disabled={openingId === file.id}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#122B1E] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B6B43] disabled:opacity-50"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      {openingId === file.id ? "Opening..." : "Open in Desktop App"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
