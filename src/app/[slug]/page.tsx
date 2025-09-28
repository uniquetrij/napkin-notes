'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getNote, saveNote, renameNote, deleteNote } from '@/lib/db';
import Editor from '@/components/editor/editor';
import { Button, buttonVariants } from '@/components/ui/button';
import { Home, Share2, Users, Edit, Trash2, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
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
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"

const POLLING_INTERVAL = 2000; // 2 seconds

export default function NotePage() {
  const params = useParams();
  const router = useRouter();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const { toast } = useToast();

  const [content, setContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [newSlug, setNewSlug] = useState(slug);
  
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  // Fetch initial content
  useEffect(() => {
    if (!slug) return;
    setNewSlug(slug);

    const fetchContent = async () => {
      setIsLoading(true);
      try {
        const noteContent = await getNote(slug);
        if (noteContent === null) {
          // If the note doesn't exist, treat it as a new note.
          setContent('');
        } else {
          setContent(noteContent || '');
        }
      } catch (error) {
        console.error("Error fetching note:", error);
        toast({
          variant: "destructive",
          title: "Error loading note",
          description: "Could not retrieve the note from the database.",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchContent();
  }, [slug, toast]);

  // Polling for real-time updates
  useEffect(() => {
    if (!slug || isTyping) return;

    const intervalId = setInterval(async () => {
      try {
        const remoteContent = await getNote(slug);
        if (remoteContent !== null && remoteContent !== content) {
          setContent(remoteContent);
        }
      } catch (error) {
        console.error("Error polling for content:", error);
      }
    }, POLLING_INTERVAL);

    return () => clearInterval(intervalId);
  }, [slug, content, isTyping]);


  const saveContent = useCallback(async (newContent: string) => {
    if (slug) {
      try {
        await saveNote(slug, newContent);
      } catch (error) {
        console.error("Error saving note:", error);
        toast({
          variant: "destructive",
          title: "Error saving",
          description: "Could not save your changes.",
        });
      } finally {
        setIsTyping(false);
      }
    }
  }, [slug, toast]);

  const handleContentChange = useCallback((newContent: string) => {
    setIsTyping(true);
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

  const handleDownload = () => {
    // Create a temporary div to strip HTML tags for plain text download
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = content;
    const textContent = tempDiv.textContent || tempDiv.innerText || "";
    
    const blob = new Blob([textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({
      title: "Downloading note...",
      description: `Your note "${slug}" is being downloaded as a text file.`,
    });
  };

  const handleRename = async () => {
    if (!newSlug || newSlug === slug) {
      return;
    }
    const res = await renameNote(slug, newSlug);
    if (res.success) {
      toast({
        title: "Note renamed!",
        description: `Renamed from "${slug}" to "${newSlug}".`,
      });
      router.push(`/${newSlug}`);
    } else {
      toast({
        variant: "destructive",
        title: "Error renaming note",
        description: res.message,
      });
      setNewSlug(slug);
    }
  };
  
  const handleDelete = async () => {
    await deleteNote(slug);
    toast({
      title: "Note deleted!",
      description: `The note "${slug}" has been deleted.`,
    });
    router.push('/');
  };

  return (
    <div className="flex min-h-screen">
      <aside className="w-16 bg-card border-r flex flex-col items-center py-4 space-y-4">
        <Button variant="ghost" size="icon" onClick={() => router.push('/')} title="Home">
          <Home className="h-5 w-5" />
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon" title="Rename Note">
              <Edit className="h-5 w-5" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Rename Note</AlertDialogTitle>
              <AlertDialogDescription>
                Enter a new name for your note. Only lowercase letters, numbers, and hyphens are allowed.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input 
              value={newSlug} 
              onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && handleRename()}
            />
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setNewSlug(slug)}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleRename}>Rename</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon" title="Delete Note">
              <Trash2 className="h-5 w-5 text-destructive" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the
                note titled "{slug}".
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className={buttonVariants({ variant: "destructive" })}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Button variant="ghost" size="icon" onClick={handleShare} title="Share Note">
          <Share2 className="h-5 w-5" />
        </Button>
        <Button variant="ghost" size="icon" onClick={handleDownload} title="Download Note">
          <Download className="h-5 w-5" />
        </Button>
        <div className="flex-grow"></div>
        <div className="relative" title="You are online">
          <Users className="h-5 w-5 text-muted-foreground"/>
          <span className="absolute -top-1 -right-1 block h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-background"></span>
        </div>
      </aside>

      <main className="flex-1 flex flex-col py-8 px-4 sm:px-8 bg-background">
        <div className="w-full flex-1 flex flex-col">
          {isLoading ? (
            <div className="space-y-4 pt-4">
              <Skeleton className="h-8 w-1/4" />
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : (
            <Editor
              content={content}
              onChange={handleContentChange}
              className="flex-1"
            />
          )}
        </div>
      </main>
    </div>
  );
}
