import { useCallback, useState } from "react";
import { Upload, Music, CheckCircle2, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AudioUploadProps {
  onFileSelect: (file: File) => void;
  selectedFile: File | null;
  onClear: () => void;
}

export function AudioUpload({ onFileSelect, selectedFile, onClear }: AudioUploadProps) {
  const [isDragActive, setIsDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type === "audio/mpeg" || file.type === "audio/wav" || file.type === "audio/mp3") {
        onFileSelect(file);
      }
    }
  }, [onFileSelect]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  }, [onFileSelect]);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <Card className="p-6 md:p-8">
      <div className="mb-4">
        <h3 className="font-display font-semibold text-xl mb-2">Audio File</h3>
        <p className="text-sm text-muted-foreground">Upload your audio file (MP3 or WAV)</p>
      </div>

      {!selectedFile ? (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`relative border-2 border-dashed rounded-lg transition-all ${
            isDragActive
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/50 hover:bg-accent/30"
          }`}
          data-testid="dropzone-audio"
        >
          <input
            type="file"
            id="audio-upload"
            accept=".mp3,.wav,audio/mpeg,audio/wav"
            onChange={handleChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            data-testid="input-audio"
          />
          <div className="flex flex-col items-center justify-center min-h-[300px] md:min-h-[400px] p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Music className="w-8 h-8 text-primary" />
            </div>
            <p className="font-semibold mb-2">
              {isDragActive ? "Drop your audio file here" : "Drop your audio file here"}
            </p>
            <p className="text-sm text-muted-foreground mb-4">or click to browse</p>
            <div className="flex flex-wrap gap-2 justify-center">
              <Badge variant="secondary">MP3</Badge>
              <Badge variant="secondary">WAV</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-4">Maximum file size: 50MB</p>
          </div>
        </div>
      ) : (
        <div className="border border-border rounded-lg p-4 bg-accent/20" data-testid="audio-preview">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate" data-testid="text-filename">
                  {selectedFile.name}
                </p>
                <p className="text-sm text-muted-foreground" data-testid="text-filesize">
                  {formatFileSize(selectedFile.size)}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClear}
              data-testid="button-clear-audio"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
