'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, onSnapshot, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Editor from '@/components/editor/editor';
import AiSuggestions from '@/components/ai/ai-suggestions';
import { Button } from '@/components/ui/button';
import { Home, Share2, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

type NoteData = {
  content: string;
  createdAt?: any;
  updatedAt?: any;
};

export default function NotePage() {
  const params = useParams();
  const router = useRouter();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const { toast } = useToast();

  const [content, setContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);
  const docRef = useRef(slug ? doc(db, 'notes', slug) : null);
  const isUpdatingFromDb = useRef(false);
  const localEditorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!slug) return;

    docRef.current = doc(db, 'notes', slug);

    const unsubscribe = onSnapshot(docRef.current, (doc) => {
      setIsLoading(false);
      if (doc.exists()) {
        const data = doc.data() as NoteData;
        const remoteContent = data.content;
        
        if (localEditorRef.current && localEditorRef.current.innerHTML !== remoteContent) {
           isUpdatingFromDb.current = true;
           setContent(remoteContent);
        }
      } else {
         // Document doesn't exist, create it on first load
         setDoc(docRef.current, { content: '', createdAt: serverTimestamp() });
         setContent('');
      }
    }, (error) => {
      console.error("Error fetching document: ", error);
      toast({
        title: "Error",
        description: "Could not load the note. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [slug, toast]);


  const saveContent = useCallback(async (newContent: string) => {
    if (!docRef.current) return;
    try {
      await setDoc(docRef.current, {
        content: newContent,
        updatedAt: serverTimestamp(),
      }, { merge: true });
    } catch (error) {
      console.error("Error saving document: ", error);
      toast({
        title: "Error",
        description: "Could not save your changes.",
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleContentChange = useCallback((newContent: string) => {
    if (isUpdatingFromDb.current) {
        isUpdatingFromDb.current = false;
        return;
    }
    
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
              editorRef={localEditorRef}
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
