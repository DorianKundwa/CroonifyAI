import { Music, Upload, X } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";

interface BackgroundMusicUploadProps {
  onFileSelect: (file: File) => void;
  selectedFile: File | null;
  onClear: () => void;
}

export function BackgroundMusicUpload({ onFileSelect, selectedFile, onClear }: BackgroundMusicUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav'];
      if (!allowedTypes.includes(file.type)) {
        alert('Please select an audio file (MP3 or WAV)');
        return;
      }
      if (file.size > 50 * 1024 * 1024) {
        alert('Audio file must be less than 50MB');
        return;
      }
      onFileSelect(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const allowedTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav'];
      if (!allowedTypes.includes(file.type)) {
        alert('Please select an audio file (MP3 or WAV)');
        return;
      }
      if (file.size > 50 * 1024 * 1024) {
        alert('Audio file must be less than 50MB');
        return;
      }
      onFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold mb-2">Background Music (Optional)</h3>
        <p className="text-sm text-muted-foreground">
          Add background music to mix with your audio (MP3 or WAV, max 50MB)
        </p>
      </div>

      {!selectedFile ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors hover-elevate"
          data-testid="dropzone-background-music"
        >
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Music className="w-8 h-8 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium mb-1">
                Click to upload or drag and drop
              </p>
              <p className="text-xs text-muted-foreground">
                MP3 or WAV (max. 50MB)
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" data-testid="button-browse-music">
              <Upload className="w-4 h-4 mr-2" />
              Browse Files
            </Button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleFileChange}
            className="hidden"
            data-testid="input-background-music"
          />
        </div>
      ) : (
        <div className="border rounded-lg p-4 flex items-center justify-between" data-testid="card-selected-music">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded bg-primary/10 flex items-center justify-center">
              <Music className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-medium text-sm" data-testid="text-music-name">{selectedFile.name}</p>
              <p className="text-xs text-muted-foreground" data-testid="text-music-size">
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClear}
            data-testid="button-clear-music"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
