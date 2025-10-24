import { CheckCircle2, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { VideoJob } from "@shared/schema";

interface ProgressIndicatorProps {
  job: VideoJob;
}

const stages = [
  { key: 'uploading', label: 'Uploading Files' },
  { key: 'analyzing', label: 'Analyzing Audio' },
  { key: 'syncing', label: 'Syncing Lyrics' },
  { key: 'generating', label: 'Generating Video' },
  { key: 'completed', label: 'Complete' },
];

export function ProgressIndicator({ job }: ProgressIndicatorProps) {
  const currentStageIndex = stages.findIndex(s => s.key === job.status);
  
  return (
    <Card className="p-8">
      <div className="space-y-8">
        <div>
          <h3 className="font-display font-semibold text-2xl mb-2">
            Creating Your Karaoke Video
          </h3>
          <p className="text-muted-foreground">
            This may take a few moments...
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm mb-2">
            <span className="font-medium" data-testid="text-progress-label">
              {job.currentStage || stages[currentStageIndex]?.label}
            </span>
            <span className="text-muted-foreground" data-testid="text-progress-percent">
              {job.progress}%
            </span>
          </div>
          <Progress value={job.progress} className="h-2" data-testid="progress-bar" />
        </div>

        <div className="space-y-3">
          {stages.map((stage, index) => {
            const isCompleted = index < currentStageIndex;
            const isCurrent = index === currentStageIndex;
            const isPending = index > currentStageIndex;

            return (
              <div
                key={stage.key}
                className="flex items-center gap-3"
                data-testid={`stage-${stage.key}`}
              >
                <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
                  isCompleted
                    ? 'bg-primary text-primary-foreground'
                    : isCurrent
                    ? 'bg-primary/20 text-primary'
                    : 'bg-muted text-muted-foreground'
                }`}>
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : isCurrent ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span className="text-xs font-semibold">{index + 1}</span>
                  )}
                </div>
                <span className={`text-sm font-medium ${
                  isCompleted || isCurrent ? 'text-foreground' : 'text-muted-foreground'
                }`}>
                  {stage.label}
                </span>
              </div>
            );
          })}
        </div>

        {job.status === 'failed' && job.errorMessage && (
          <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg" data-testid="error-message">
            <p className="text-sm text-destructive font-medium">
              {job.errorMessage}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}
