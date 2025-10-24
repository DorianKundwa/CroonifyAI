import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Trash2, Video, Calendar, FileText, Palette, Monitor, Zap, Play } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Video as VideoType } from "@shared/schema";
import { format } from "date-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { VideoPlayer } from "@/components/VideoPlayer";

export default function Gallery() {
  const { toast } = useToast();
  const [previewVideo, setPreviewVideo] = useState<VideoType | null>(null);

  // Fetch all videos
  const { data: videos = [], isLoading } = useQuery<VideoType[]>({
    queryKey: ['/api/videos'],
  });

  // Delete video mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest('DELETE', `/api/videos/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/videos'] });
      toast({
        title: "Video deleted",
        description: "The video has been removed from your gallery.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handlePreview = (video: VideoType) => {
    if (video.status !== 'completed' || !video.videoFilename) {
      toast({
        title: "Video not ready",
        description: "Please wait for the video to finish processing.",
        variant: "destructive",
      });
      return;
    }
    setPreviewVideo(video);
  };

  const handleDownload = async (video: VideoType) => {
    if (video.status !== 'completed' || !video.videoFilename) {
      toast({
        title: "Video not ready",
        description: "Please wait for the video to finish processing.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch(`/api/videos/${video.id}/download`);
      if (!response.ok) throw new Error('Download failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${video.title}.mp4`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Download started",
        description: `Downloading ${video.title}.mp4`,
      });
    } catch (error) {
      toast({
        title: "Download failed",
        description: "Failed to download video file.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadFromPreview = () => {
    if (previewVideo) {
      handleDownload(previewVideo);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { variant: "default" | "secondary" | "destructive" | "outline", label: string }> = {
      uploading: { variant: "secondary", label: "Uploading" },
      processing: { variant: "default", label: "Processing" },
      completed: { variant: "outline", label: "Completed" },
      failed: { variant: "destructive", label: "Failed" },
    };

    const config = statusConfig[status] || { variant: "secondary", label: status };
    return <Badge variant={config.variant} data-testid={`badge-status-${status}`}>{config.label}</Badge>;
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Video className="w-12 h-12 mx-auto mb-4 animate-pulse text-primary" />
            <p className="text-muted-foreground">Loading your videos...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="heading-gallery">My Video Gallery</h1>
          <p className="text-muted-foreground">Manage and download your karaoke videos</p>
        </div>
        <Badge variant="secondary" data-testid="badge-video-count">
          {videos.length} {videos.length === 1 ? 'video' : 'videos'}
        </Badge>
      </div>

      {videos.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Video className="w-16 h-16 mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No videos yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Create your first karaoke video to get started
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((video) => (
            <Card key={video.id} data-testid={`card-video-${video.id}`} className="hover-elevate">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="truncate" data-testid={`text-title-${video.id}`}>
                      {video.title}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-1">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(video.createdAt), 'MMM d, yyyy')}
                    </CardDescription>
                  </div>
                  {getStatusBadge(video.status)}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Progress bar for processing videos */}
                {video.status === 'processing' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Processing</span>
                      <span className="font-medium">{video.progress}%</span>
                    </div>
                    <div className="h-2 bg-secondary rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary transition-all duration-300"
                        style={{ width: `${video.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Video settings summary */}
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Monitor className="w-4 h-4" />
                    <span>{video.resolution}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Zap className="w-4 h-4" />
                    <span className="capitalize">{video.quality}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground col-span-2">
                    <Palette className="w-4 h-4" />
                    <div className="flex items-center gap-1">
                      <div 
                        className="w-4 h-4 rounded border border-border" 
                        style={{ backgroundColor: video.backgroundColor }}
                      />
                      <span className="text-xs">/</span>
                      <div 
                        className="w-4 h-4 rounded border border-border" 
                        style={{ backgroundColor: video.textColor }}
                      />
                      <span className="ml-1">{video.fontSize}px</span>
                    </div>
                  </div>
                  {video.animationStyle !== 'none' && (
                    <div className="flex items-center gap-2 text-muted-foreground col-span-2">
                      <FileText className="w-4 h-4" />
                      <span className="capitalize">{video.animationStyle.replace('-', ' ')}</span>
                    </div>
                  )}
                </div>

                {/* Error message */}
                {video.status === 'failed' && video.errorMessage && (
                  <div className="p-2 bg-destructive/10 text-destructive text-sm rounded">
                    {video.errorMessage}
                  </div>
                )}
              </CardContent>

              <CardFooter className="flex gap-2">
                <Button
                  variant="default"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleDownload(video)}
                  disabled={video.status !== 'completed'}
                  data-testid={`button-download-${video.id}`}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      size="sm"
                      data-testid={`button-delete-${video.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete video?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete "{video.title}" and its associated files. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => deleteMutation.mutate(video.id)}
                        data-testid="button-confirm-delete"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
