import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Settings } from "lucide-react";
import type { VideoQuality } from "@shared/schema";

interface QualityCustomizationProps {
  quality: VideoQuality;
  onQualityChange: (quality: VideoQuality) => void;
}

export function QualityCustomization({ quality, onQualityChange }: QualityCustomizationProps) {
  const handleResolutionChange = (resolution: string) => {
    onQualityChange({ ...quality, resolution: resolution as VideoQuality['resolution'] });
  };

  const handleQualityChange = (qualityPreset: string) => {
    onQualityChange({ ...quality, quality: qualityPreset as VideoQuality['quality'] });
  };

  return (
    <Card data-testid="card-quality-customization">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" />
          <CardTitle>Quality Settings</CardTitle>
        </div>
        <CardDescription>Choose resolution and encoding quality</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Resolution */}
        <div className="space-y-3">
          <Label htmlFor="resolution">Resolution</Label>
          <Select value={quality.resolution} onValueChange={handleResolutionChange}>
            <SelectTrigger id="resolution" data-testid="select-resolution">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="720p">720p (1280x720) - Standard HD</SelectItem>
              <SelectItem value="1080p">1080p (1920x1080) - Full HD</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">
            {quality.resolution === '720p' 
              ? 'Faster processing, smaller file size' 
              : 'Higher quality, larger file size'}
          </p>
        </div>

        {/* Quality Preset */}
        <div className="space-y-3">
          <Label htmlFor="quality-preset">Encoding Quality</Label>
          <Select value={quality.quality} onValueChange={handleQualityChange}>
            <SelectTrigger id="quality-preset" data-testid="select-quality-preset">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ultrafast">Ultrafast - Quickest encoding</SelectItem>
              <SelectItem value="fast">Fast - Quick processing</SelectItem>
              <SelectItem value="medium">Medium - Balanced</SelectItem>
              <SelectItem value="high">High - Best quality</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">
            {quality.quality === 'ultrafast' && 'Fastest generation, lower quality - great for testing'}
            {quality.quality === 'fast' && 'Quick generation time, good quality'}
            {quality.quality === 'medium' && 'Balanced between speed and quality'}
            {quality.quality === 'high' && 'Slower generation, highest quality'}
          </p>
        </div>

        {/* Info Box */}
        <div className="bg-muted rounded-md p-4" data-testid="preview-quality-info">
          <p className="text-sm font-medium mb-1">Current Settings:</p>
          <p className="text-sm text-muted-foreground">
            Resolution: <span className="font-medium text-foreground">{quality.resolution}</span>
            {' • '}
            Quality: <span className="font-medium text-foreground capitalize">{quality.quality}</span>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
