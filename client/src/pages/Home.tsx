import { Music, Sparkles, VideoIcon, Download, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import heroImage from "@assets/generated_images/Karaoke_hero_background_image_9612c0bb.png";
import sampleVideo from "@assets/generated_images/Sample_karaoke_video_preview_0cf7fff2.png";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 pt-16 md:pt-20">
        <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(${heroImage})`,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/95 via-background/80 to-background" />
          
          <div className="relative z-10 max-w-6xl mx-auto px-4 md:px-8 py-16 md:py-24 text-center">
            <div className="animate-slide-up">
              <h1 className="font-display font-bold text-4xl md:text-6xl lg:text-7xl mb-6 leading-tight">
                Transform Audio into
                <br />
                <span className="text-primary">Stunning Karaoke Videos</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
                AI-powered lyrics synchronization meets professional video generation.
                Create karaoke videos in minutes, not hours.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Link href="/create">
                  <Button size="lg" className="px-8 py-6 text-lg" data-testid="button-start-creating">
                    Start Creating
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <Button
                  size="lg"
                  variant="outline"
                  className="px-8 py-6 text-lg backdrop-blur-sm bg-background/50"
                  data-testid="button-watch-demo"
                  onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  How It Works
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-16 md:py-24 bg-card/50">
          <div className="max-w-7xl mx-auto px-4 md:px-8">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="font-display font-bold text-3xl md:text-4xl mb-4">
                How It Works
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Three simple steps to create professional karaoke videos
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
              <div className="hidden md:block absolute top-1/3 left-1/6 right-1/6 h-0.5 bg-border" />
              
              {[
                {
                  step: 1,
                  icon: Music,
                  title: "Upload Audio & Lyrics",
                  description: "Drag and drop your audio file (MP3 or WAV) and enter your lyrics text or upload a .txt file.",
                },
                {
                  step: 2,
                  icon: Sparkles,
                  title: "AI Synchronization",
                  description: "Our AI-powered engine analyzes your audio and synchronizes lyrics with perfect timing using Aeneas technology.",
                },
                {
                  step: 3,
                  icon: VideoIcon,
                  title: "Generate & Download",
                  description: "Watch as your karaoke video is generated with beautiful text animations. Download and share instantly.",
                },
              ].map((item) => (
                <Card key={item.step} className="relative hover-elevate">
                  <CardContent className="p-6 md:p-8 text-center">
                    <div className="relative inline-block mb-6">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center relative z-10">
                        <item.icon className="w-8 h-8 text-primary" />
                      </div>
                      <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm z-20">
                        {item.step}
                      </div>
                    </div>
                    <h3 className="font-display font-semibold text-xl mb-3">
                      {item.title}
                    </h3>
                    <p className="text-muted-foreground">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="py-16 md:py-24">
          <div className="max-w-7xl mx-auto px-4 md:px-8">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="font-display font-bold text-3xl md:text-4xl mb-4">
                Powerful Features
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Everything you need to create professional karaoke videos
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  icon: Sparkles,
                  title: "AI-Powered Sync",
                  description: "Advanced Aeneas algorithm ensures perfect timing between audio and lyrics for professional results.",
                },
                {
                  icon: VideoIcon,
                  title: "Beautiful Animations",
                  description: "Smooth text animations and transitions that highlight lyrics at the perfect moment.",
                },
                {
                  icon: Download,
                  title: "Instant Download",
                  description: "Generate videos quickly and download them immediately in high quality for any use.",
                },
              ].map((feature, index) => (
                <Card key={index} className="hover-elevate">
                  <CardContent className="p-6 md:p-8">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <feature.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="font-semibold text-xl mb-3">
                      {feature.title}
                    </h3>
                    <p className="text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 md:py-24 bg-card/50">
          <div className="max-w-4xl mx-auto px-4 md:px-8">
            <div className="text-center mb-8">
              <h2 className="font-display font-bold text-3xl md:text-4xl mb-4">
                See It In Action
              </h2>
              <p className="text-lg text-muted-foreground">
                Example of a generated karaoke video
              </p>
            </div>

            <Card className="overflow-hidden">
              <div className="aspect-video bg-black">
                <img
                  src={sampleVideo}
                  alt="Sample karaoke video showing synchronized lyrics"
                  className="w-full h-full object-cover"
                  data-testid="img-sample-video"
                />
              </div>
            </Card>
          </div>
        </section>

        <section className="py-16 md:py-24">
          <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
            <h2 className="font-display font-bold text-3xl md:text-4xl mb-6">
              Ready to Create Your First
              <br />
              Karaoke Video?
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              Start creating professional karaoke videos in minutes
            </p>
            <Link href="/create">
              <Button size="lg" className="px-8 py-6 text-lg" data-testid="button-get-started-bottom">
                Get Started Now
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
