import { useState } from "react";
import { FileText, Type } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface LyricsInputProps {
  lyrics: string;
  onLyricsChange: (lyrics: string) => void;
}

export function LyricsInput({ lyrics, onLyricsChange }: LyricsInputProps) {
  const [activeTab, setActiveTab] = useState<string>("text");

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === "text/plain") {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        onLyricsChange(text);
      };
      reader.readAsText(file);
    }
  };

  const lineCount = lyrics.split('\n').length;
  const charCount = lyrics.length;

  return (
    <Card className="p-6 md:p-8">
      <div className="mb-4">
        <h3 className="font-display font-semibold text-xl mb-2">Lyrics</h3>
        <p className="text-sm text-muted-foreground">Enter your lyrics or upload a text file</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2 mb-4">
          <TabsTrigger value="text" data-testid="tab-text">
            <Type className="w-4 h-4 mr-2" />
            Type Lyrics
          </TabsTrigger>
          <TabsTrigger value="upload" data-testid="tab-upload">
            <FileText className="w-4 h-4 mr-2" />
            Upload File
          </TabsTrigger>
        </TabsList>

        <TabsContent value="text" className="mt-0">
          <div className="space-y-4">
            <Textarea
              placeholder="Enter your lyrics here...&#10;&#10;Each line will appear separately in the karaoke video.&#10;&#10;Example:&#10;Take me home, country roads&#10;To the place I belong&#10;West Virginia, mountain mama"
              value={lyrics}
              onChange={(e) => onLyricsChange(e.target.value)}
              className="min-h-[200px] font-mono text-sm resize-none"
              data-testid="textarea-lyrics"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span data-testid="text-line-count">{lineCount} lines</span>
              <span data-testid="text-char-count">{charCount} characters</span>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="upload" className="mt-0">
          <div className="border-2 border-dashed border-border rounded-lg hover:border-primary/50 hover:bg-accent/30 transition-all">
            <input
              type="file"
              id="lyrics-file-upload"
              accept=".txt,text/plain"
              onChange={handleFileUpload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              data-testid="input-lyrics-file"
            />
            <div className="flex flex-col items-center justify-center min-h-[200px] p-8 text-center relative">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <FileText className="w-6 h-6 text-primary" />
              </div>
              <p className="font-semibold mb-1">Upload lyrics file</p>
              <p className="text-sm text-muted-foreground">Click to browse for a .txt file</p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </Card>
  );
}
