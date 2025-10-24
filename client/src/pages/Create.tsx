import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Loader2, Save } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AudioUpload } from "@/components/AudioUpload";
import { LyricsInput } from "@/components/LyricsInput";
import { StyleCustomization } from "@/components/StyleCustomization";
import { QualityCustomization } from "@/components/QualityCustomization";
import { BackgroundMusicUpload } from "@/components/BackgroundMusicUpload";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { VideoPlayer } from "@/components/VideoPlayer";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { VideoJob, VideoStyle, VideoQuality } from "@shared/schema";

export default function Create() {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [backgroundMusic, setBackgroundMusic] = useState<File | null>(null);
  const [lyrics, setLyrics] = useState("");
  const [saveToGallery, setSaveToGallery] = useState(false);
  const [title, setTitle] = useState("");
  const [style, setStyle] = useState<VideoStyle>({
    backgroundColor: '#6B21A8',
    textColor: '#FFFFFF',
    fontSize: 48,
    fontFamily: 'DejaVu Sans',
    animationStyle: 'none',
  });
  const [quality, setQuality] = useState<VideoQuality>({
    resolution: '720p',
    quality: 'medium',
  });
  const [jobId, setJobId] = useState<string | null>(null);
  const { toast } = useToast();

  const createJobMutation = useMutation({
    mutationFn: async () => {
      if (!audioFile || !lyrics) {
        throw new Error("Audio file and lyrics are required");
      }

      if (saveToGallery && !title.trim()) {
        throw new Error("Title is required when saving to gallery");
      }

      const formData = new FormData();
      formData.append("audio", audioFile);
      formData.append("lyrics", lyrics);
      formData.append("style", JSON.stringify(style));
      formData.append("quality", JSON.stringify(quality));
      
      if (backgroundMusic) {
        formData.append("backgroundMusic", backgroundMusic);
      }
      
      if (saveToGallery) {
        formData.append("title", title.trim());
      }

      const endpoint = saveToGallery ? "/api/videos" : "/api/jobs";
      const response = await fetch(endpoint, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create job");
      }

      return response.json();
    },
    onSuccess: (data: any) => {
      if (saveToGallery) {
        toast({
          title: "Saved to gallery!",
          description: "Your video is being generated and will appear in your gallery.",
        });
        window.location.href = "/gallery";
      } else {
        setJobId(data.id);
        toast({
          title: "Job created!",
          description: "Your karaoke video is being generated.",
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const { data: job, isLoading: isJobLoading, error: jobError } = useQuery<VideoJob>({
    queryKey: ["/api/jobs", jobId],
    queryFn: async () => {
      if (!jobId) throw new Error("No job ID");
      const response = await fetch(`/api/jobs/${jobId}`);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to fetch job status");
      }
      return response.json();
    },
    enabled: !!jobId,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return false;
      if (data.status === "completed" || data.status === "failed") {
        return false;
      }
      return 2000;
    },
    retry: 3,
  });

  const handleSubmit = () => {
    if (!audioFile) {
      toast({
        title: "Missing audio file",
        description: "Please upload an audio file",
        variant: "destructive",
      });
      return;
    }

    if (!lyrics.trim()) {
      toast({
        title: "Missing lyrics",
        description: "Please enter lyrics for your karaoke video",
        variant: "destructive",
      });
      return;
    }

    createJobMutation.mutate();
  };

  const handleDownload = () => {
    if (job?.videoFilename) {
      window.open(`/api/download/${job.id}`, "_blank");
    }
  };

  const handleCreateAnother = () => {
    setAudioFile(null);
    setBackgroundMusic(null);
    setLyrics("");
    setJobId(null);
    setSaveToGallery(false);
    setTitle("");
    setStyle({
      backgroundColor: '#6B21A8',
      textColor: '#FFFFFF',
      fontSize: 48,
      fontFamily: 'DejaVu Sans',
      animationStyle: 'none',
    });
    setQuality({
      resolution: '720p',
      quality: 'medium',
    });
  };

  const isProcessing = job && job.status !== "completed" && job.status !== "failed";
  const isCompleted = job?.status === "completed";
  const canSubmit = audioFile && lyrics.trim() && !createJobMutation.isPending;

  // Show toast for job query errors
  useEffect(() => {
    if (jobError && jobId) {
      toast({
        title: "Error fetching job status",
        description: jobError instanceof Error ? jobError.message : "Failed to fetch job status. Please try again.",
        variant: "destructive",
      });
    }
  }, [jobError, jobId, toast]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 pt-16 md:pt-20 pb-16">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 md:py-12">
          <div className="mb-8">
            <Link href="/">
              <span className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors mb-4 cursor-pointer" data-testid="link-back">
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back to Home
              </span>
            </Link>
            <h1 className="font-display font-bold text-3xl md:text-4xl mb-2">
              Create Karaoke Video
            </h1>
            <p className="text-muted-foreground">
              Upload your audio and lyrics to generate a professional karaoke video
            </p>
          </div>

          {!jobId ? (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <AudioUpload
                  onFileSelect={setAudioFile}
                  selectedFile={audioFile}
                  onClear={() => setAudioFile(null)}
                />
                <LyricsInput lyrics={lyrics} onLyricsChange={setLyrics} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <StyleCustomization style={style} onStyleChange={setStyle} />
                <QualityCustomization quality={quality} onQualityChange={setQuality} />
              </div>

              <BackgroundMusicUpload
                onFileSelect={setBackgroundMusic}
                selectedFile={backgroundMusic}
                onClear={() => setBackgroundMusic(null)}
              />

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="save-to-gallery"
                    checked={saveToGallery}
                    onCheckedChange={(checked) => setSaveToGallery(checked === true)}
                    data-testid="checkbox-save-to-gallery"
                  />
                  <Label htmlFor="save-to-gallery" className="text-sm font-medium cursor-pointer">
                    <div className="flex items-center gap-2">
                      <Save className="w-4 h-4" />
                      Save to Gallery
                    </div>
                    <p className="text-xs text-muted-foreground font-normal mt-1">
                      Keep this video in your gallery for future access
                    </p>
                  </Label>
                </div>

                {saveToGallery && (
                  <div className="space-y-2">
                    <Label htmlFor="video-title">Video Title *</Label>
                    <Input
                      id="video-title"
                      type="text"
                      placeholder="e.g., My Awesome Karaoke Song"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      data-testid="input-video-title"
                      required={saveToGallery}
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <Button
                  size="lg"
                  onClick={handleSubmit}
                  disabled={!canSubmit || (saveToGallery && !title.trim())}
                  className="px-8"
                  data-testid="button-generate"
                >
                  {createJobMutation.isPending ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : saveToGallery ? (
                    <>
                      <Save className="w-5 h-5 mr-2" />
                      Save & Generate Video
                    </>
                  ) : (
                    <>
                      Generate Video
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : isProcessing ? (
            <div className="max-w-2xl mx-auto">
              {job && <ProgressIndicator job={job} />}
            </div>
          ) : isCompleted && job ? (
            <div className="space-y-8">
              <div className="max-w-4xl mx-auto">
                <VideoPlayer
                  videoUrl={`/api/download/${job.id}`}
                  onDownload={handleDownload}
                />
              </div>

              <div className="flex justify-center">
                <Button
                  variant="outline"
                  onClick={handleCreateAnother}
                  data-testid="button-create-another"
                >
                  Create Another Video
                </Button>
              </div>
            </div>
          ) : job?.status === "failed" ? (
            <div className="max-w-2xl mx-auto">
              {job && <ProgressIndicator job={job} />}
              <div className="mt-8 flex justify-center">
                <Button
                  variant="outline"
                  onClick={handleCreateAnother}
                  data-testid="button-try-again"
                >
                  Try Again
                </Button>
              </div>
            </div>
          ) : jobError ? (
            <div className="max-w-2xl mx-auto">
              <div className="p-8 bg-destructive/10 border border-destructive/20 rounded-lg text-center" data-testid="error-container">
                <h3 className="font-semibold text-lg mb-2 text-destructive">Failed to Load Job Status</h3>
                <p className="text-sm text-muted-foreground mb-6">
                  We couldn't fetch the status of your video generation job. Please try again.
                </p>
                <Button
                  variant="outline"
                  onClick={handleCreateAnother}
                  data-testid="button-restart"
                >
                  Start Over
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </main>

      <Footer />
    </div>
  );
}
