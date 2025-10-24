import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Palette } from "lucide-react";
import type { VideoStyle } from "@shared/schema";

interface StyleCustomizationProps {
  style: VideoStyle;
  onStyleChange: (style: VideoStyle) => void;
}

const PRESET_COLORS = [
  { name: "Purple", value: "#6B21A8" },
  { name: "Blue", value: "#1E40AF" },
  { name: "Red", value: "#991B1B" },
  { name: "Green", value: "#065F46" },
  { name: "Orange", value: "#C2410C" },
  { name: "Pink", value: "#BE185D" },
  { name: "Black", value: "#000000" },
];

const TEXT_COLORS = [
  { name: "White", value: "#FFFFFF" },
  { name: "Yellow", value: "#FDE047" },
  { name: "Cyan", value: "#22D3EE" },
  { name: "Orange", value: "#FB923C" },
  { name: "Green", value: "#4ADE80" },
  { name: "Pink", value: "#F9A8D4" },
];

export function StyleCustomization({ style, onStyleChange }: StyleCustomizationProps) {
  const handleBackgroundChange = (color: string) => {
    onStyleChange({ ...style, backgroundColor: color });
  };

  const handleTextColorChange = (color: string) => {
    onStyleChange({ ...style, textColor: color });
  };

  const handleFontSizeChange = (value: number[]) => {
    onStyleChange({ ...style, fontSize: value[0] });
  };

  const handleFontFamilyChange = (fontFamily: string) => {
    onStyleChange({ ...style, fontFamily: fontFamily as VideoStyle['fontFamily'] });
  };

  const handleAnimationStyleChange = (animationStyle: string) => {
    onStyleChange({ ...style, animationStyle: animationStyle as VideoStyle['animationStyle'] });
  };

  return (
    <Card data-testid="card-style-customization">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Palette className="w-5 h-5 text-primary" />
          <CardTitle>Video Styling</CardTitle>
        </div>
        <CardDescription>Customize the appearance of your karaoke video</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Background Color */}
        <div className="space-y-3">
          <Label htmlFor="bg-color">Background Color</Label>
          <div className="grid grid-cols-4 gap-2">
            {PRESET_COLORS.map((color) => (
              <button
                key={color.value}
                onClick={() => handleBackgroundChange(color.value)}
                className={`h-12 rounded-md border-2 transition-all hover-elevate active-elevate-2 ${
                  style.backgroundColor === color.value
                    ? 'border-primary ring-2 ring-primary ring-offset-2'
                    : 'border-border'
                }`}
                style={{ backgroundColor: color.value }}
                title={color.name}
                data-testid={`button-bg-${color.name.toLowerCase()}`}
              />
            ))}
          </div>
        </div>

        {/* Text Color */}
        <div className="space-y-3">
          <Label htmlFor="text-color">Text Color</Label>
          <div className="grid grid-cols-3 gap-2">
            {TEXT_COLORS.map((color) => (
              <button
                key={color.value}
                onClick={() => handleTextColorChange(color.value)}
                className={`h-12 rounded-md border-2 transition-all hover-elevate active-elevate-2 flex items-center justify-center ${
                  style.textColor === color.value
                    ? 'border-primary ring-2 ring-primary ring-offset-2'
                    : 'border-border'
                }`}
                style={{ backgroundColor: color.value }}
                title={color.name}
                data-testid={`button-text-${color.name.toLowerCase()}`}
              >
                <span className="text-xs font-semibold text-black mix-blend-difference">
                  Aa
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Font Family */}
        <div className="space-y-3">
          <Label htmlFor="font-family">Font Family</Label>
          <Select value={style.fontFamily} onValueChange={handleFontFamilyChange}>
            <SelectTrigger id="font-family" data-testid="select-font-family">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="DejaVu Sans">DejaVu Sans (Default)</SelectItem>
              <SelectItem value="Arial">Arial</SelectItem>
              <SelectItem value="Times New Roman">Times New Roman</SelectItem>
              <SelectItem value="Courier New">Courier New</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Font Size */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="font-size">Font Size</Label>
            <span className="text-sm text-muted-foreground" data-testid="text-font-size">
              {style.fontSize}px
            </span>
          </div>
          <Slider
            id="font-size"
            min={24}
            max={72}
            step={2}
            value={[style.fontSize]}
            onValueChange={handleFontSizeChange}
            data-testid="slider-font-size"
          />
        </div>

        {/* Animation Style */}
        <div className="space-y-3">
          <Label htmlFor="animation-style">Text Animation</Label>
          <Select value={style.animationStyle} onValueChange={handleAnimationStyleChange}>
            <SelectTrigger id="animation-style" data-testid="select-animation-style">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None - Static text</SelectItem>
              <SelectItem value="fade-in">Fade In - Gradual appearance</SelectItem>
              <SelectItem value="slide-up">Slide Up - From bottom</SelectItem>
              <SelectItem value="slide-down">Slide Down - From top</SelectItem>
              <SelectItem value="zoom-in">Zoom In - Scale effect</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Preview */}
        <div className="space-y-2">
          <Label>Preview</Label>
          <div
            className="h-24 rounded-md flex items-center justify-center p-4"
            style={{ backgroundColor: style.backgroundColor }}
            data-testid="preview-style"
          >
            <p
              style={{
                color: style.textColor,
                fontSize: `${Math.min(style.fontSize / 2, 24)}px`,
                fontFamily: style.fontFamily,
                textShadow: '2px 2px 4px rgba(0,0,0,0.7)',
              }}
              className="text-center font-bold"
            >
              Sample Lyrics Text
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
