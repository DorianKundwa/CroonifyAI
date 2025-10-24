import { Music2, Video } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-background/80 border-b border-border">
      <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 md:h-20 flex items-center justify-between">
        <Link href="/">
          <div className="flex items-center gap-2 hover-elevate active-elevate-2 rounded-md px-2 py-1 -ml-2 cursor-pointer" data-testid="link-home">
            <Music2 className="w-8 h-8 text-primary" />
            <span className="font-display font-bold text-xl md:text-2xl">
              Croonify AI
            </span>
          </div>
        </Link>
        
        <nav className="flex items-center gap-2 md:gap-4">
          <Link href="/gallery">
            <Button variant="ghost" size="default" data-testid="button-gallery" className="gap-2">
              <Video className="w-4 h-4" />
              <span className="hidden sm:inline">Gallery</span>
            </Button>
          </Link>
          <Link href="/create">
            <Button variant="default" size="default" data-testid="button-get-started">
              Get Started
            </Button>
          </Link>
        </nav>
      </div>
    </header>
  );
}
