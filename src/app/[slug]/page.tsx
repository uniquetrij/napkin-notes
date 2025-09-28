'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Editor from '@/components/editor/editor';
import AiSuggestions from '@/components/ai/ai-suggestions';
import { Button } from '@/components/ui/button';
import { Home, Share2, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

// Simple client-side in-memory database for notes
const notes = new Map<string, string>();

export default function NotePage() {
  const params = useParams();
  const router = useRouter();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const { toast } = useToast();

  const [content, setContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!slug) return;
    
    setIsLoading(true);
    // Simulate loading from DB
    setTimeout(() => {
        const initialContent = notes.get(slug) ?? '';
        setContent(initialContent);
        if(!notes.has(slug)) {
            notes.set(slug, initialContent);
        }
        setIsLoading(false);
    }, 200);

  }, [slug]);


  const saveContent = useCallback((newContent: string) => {
    if (slug) {
        notes.set(slug, newContent);
    }
  }, [slug]);

  const handleContentChange = useCallback((newContent: string) => {
    setContent(newContent);
    
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    debounceTimeout.current = setTimeout(() => {
      saveContent(newContent);
    }, 500);
  }, [saveContent]);
  
  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: "Copied to clipboard!",
      description: "You can now share this note's URL.",
    });
  };

  return (
    <div className="flex min-h-screen">
      <aside className="w-16 bg-card border-r flex flex-col items-center py-4 space-y-4">
        <Button variant="ghost" size="icon" onClick={() => router.push('/')} title="Home">
          <Home className="h-5 w-5" />
        </Button>
        <Button variant="ghost" size="icon" onClick={handleShare} title="Share Note">
          <Share2 className="h-5 w-5" />
        </Button>
        <div className="flex-grow"></div>
        <div className="relative" title="You are online">
          <Users className="h-5 w-5 text-muted-foreground"/>
          <span className="absolute -top-1 -right-1 block h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-background"></span>
        </div>
      </aside>

      <main className="flex-1 flex justify-center py-8 px-4 sm:px-8 bg-background">
        <div className="w-full max-w-4xl flex flex-col">
          {isLoading ? (
            <div className="space-y-4 pt-16">
              <Skeleton className="h-8 w-1/4" />
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : (
            <Editor
              content={content}
              onChange={handleContentChange}
            />
          )}
        </div>
      </main>

      <aside className="w-80 border-l bg-card hidden lg:block">
        <AiSuggestions content={content} />
      </aside>
    </div>
  );
}
