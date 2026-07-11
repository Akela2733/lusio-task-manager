import React, { useRef, useState } from 'react';
import { Upload, File, X, Image, Download, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { FileCategory } from '../../lib/types';

const ALLOWED_EXTS = ['jpg', 'jpeg', 'png', 'psd', 'ai', 'zip'];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getExt(filename: string) {
  return filename.split('.').pop()?.toLowerCase() ?? '';
}

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  category: FileCategory;
  dataUrl: string;
}

interface FileUploadProps {
  orderId: string;
  category: FileCategory;
  label: string;
  files: UploadedFile[];
  onAdd: (file: UploadedFile) => void;
  onRemove: (id: string) => void;
  readOnly?: boolean;
}

export default function FileUpload({ orderId, category, label, files, onAdd, onRemove, readOnly = false }: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFiles = async (fileList: FileList) => {
    setUploading(true);
    for (const file of Array.from(fileList)) {
      const ext = getExt(file.name);
      if (!ALLOWED_EXTS.includes(ext)) {
        alert(`File type .${ext} not allowed. Accepted: JPG, PNG, PSD, AI, ZIP`);
        continue;
      }
      
      const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
      const filePath = `${orderId}/${category}/${Date.now()}_${safeName}`;
      
      const { error } = await supabase.storage.from('order_files').upload(filePath, file, { upsert: false });
      
      if (error) {
        alert(`Failed to upload ${file.name}: ${error.message}`);
        continue;
      }
      
      const { data: publicUrlData } = supabase.storage.from('order_files').getPublicUrl(filePath);

      onAdd({
        id: `file-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name: file.name,
        size: file.size,
        type: file.type,
        category,
        dataUrl: publicUrlData.publicUrl,
      });
    }
    setUploading(false);
  };

  return (
    <div>
      <div className="form-label" style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
        <span>{label}</span>
        {uploading && <span style={{ color: 'var(--accent-cyan)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}><Loader2 size={12} className="spin" /> Uploading...</span>}
      </div>
      {!readOnly && (
        <div
          className={`file-drop-zone ${dragging ? 'dragging' : ''}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => {
            e.preventDefault();
            setDragging(false);
            if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
          }}
        >
          <div className="file-drop-icon">
            <Upload size={28} />
          </div>
          <div className="file-drop-text">Drop files here or <span style={{ color: 'var(--accent-purple-light)' }}>browse</span></div>
          <div className="file-drop-hint">Accepted: JPG, PNG, PSD, AI, ZIP</div>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.psd,.ai,.zip"
            style={{ display: 'none' }}
            onChange={e => e.target.files && handleFiles(e.target.files)}
          />
        </div>
      )}

      {files.length > 0 && (
        <div className="file-list">
          {files.map(f => {
            const isImage = ['jpg', 'jpeg', 'png'].includes(getExt(f.name));
            return (
              <div key={f.id} className="file-item">
                <span className="file-item-icon">
                  {isImage ? <Image size={16} /> : <File size={16} />}
                </span>
                <span className="file-item-name" title={f.name}>{f.name}</span>
                <span className="file-item-size">{formatBytes(f.size)}</span>
                <div style={{ display: 'flex', gap: 4 }}>
                  {f.dataUrl && (
                    <a
                      href={f.dataUrl}
                      download={f.name}
                      className="btn btn-ghost btn-icon btn-sm"
                      style={{ color: 'var(--accent-cyan)', padding: '2px' }}
                      title={`Download ${f.name}`}
                    >
                      <Download size={14} />
                    </a>
                  )}
                  {!readOnly && (
                    <button
                      className="btn btn-ghost btn-icon btn-sm"
                      onClick={() => onRemove(f.id)}
                      style={{ color: 'var(--accent-red)', padding: '2px' }}
                      aria-label={`Remove ${f.name}`}
                      title={`Remove ${f.name}`}
                    >
                      <X size={14} />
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
