'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getNote, saveNote, renameNote, deleteNote, getNoteWithPassword, setPassword, duplicateNote } from '@/lib/db';
import Editor from '@/components/editor/editor';
import { Button, buttonVariants } from '@/components/ui/button';
import { Home, Share2, Users, Edit, Trash2, Download, Lock, Unlock, Copy } from 'lucide-react';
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
import { ThemeToggle } from '@/components/theme-toggle';

const POLLING_INTERVAL = 2000; // 2 seconds

function PasswordPrompt({ onPasswordSubmit }: { onPasswordSubmit: (password: string) => void }) {
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onPasswordSubmit(password);
  };

  return (
    <div className="flex flex-col items-center justify-center h-full">
      <div className="w-full max-w-sm p-8 space-y-4 bg-card rounded-lg shadow-lg border">
        <h2 className="text-2xl font-bold text-center text-card-foreground">Password Protected</h2>
        <p className="text-center text-muted-foreground">This note is protected. Please enter the password to continue.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            autoFocus
          />
          <Button type="submit" className="w-full">
            <Unlock className="mr-2 h-4 w-4" />
            Unlock
          </Button>
        </form>
      </div>
    </div>
  );
}

const generateRandomString = (length = 4) => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export default function NotePage() {
  const params = useParams();
  const router = useRouter();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const { toast } = useToast();

  const [content, setContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [newSlug, setNewSlug] = useState(slug);
  const [duplicateSlug, setDuplicateSlug] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasPassword, setHasPassword] = useState(false);
  const [password, setPasswordState] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  const fetchContent = useCallback(async () => {
    if (!slug) return;
    setIsLoading(true);
    try {
      const { content: noteContent, hasPassword: noteHasPassword } = await getNote(slug);
      setHasPassword(noteHasPassword);
      if (noteHasPassword) {
        setNeedsPassword(true);
        setIsAuthenticated(false);
      } else {
        setContent(noteContent || '');
        setNeedsPassword(false);
        setIsAuthenticated(true);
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
  }, [slug, toast]);
  
  // Fetch initial content
  useEffect(() => {
    setNewSlug(slug);
    fetchContent();
  }, [slug, fetchContent]);

  // Polling for real-time updates
  useEffect(() => {
    if (!slug || isTyping || !isAuthenticated) return;

    const intervalId = setInterval(async () => {
      try {
        const { content: remoteContent, hasPassword: remoteHasPassword } = await getNote(slug);
        setHasPassword(remoteHasPassword);
        if (remoteHasPassword && !isAuthenticated) {
          setNeedsPassword(true);
        } else if (remoteContent !== null && remoteContent !== content) {
          // This logic might be tricky with encrypted content. 
          // For now, we assume polling stops if content is locked.
          // A more robust solution might involve version numbers.
          if (!hasPassword) {
             setContent(remoteContent);
          }
        }
      } catch (error) {
        console.error("Error polling for content:", error);
      }
    }, POLLING_INTERVAL);

    return () => clearInterval(intervalId);
  }, [slug, content, isTyping, isAuthenticated, hasPassword]);


  const saveContent = useCallback(async (newContent: string) => {
    if (slug && isAuthenticated) {
      try {
        // Pass password if the note is protected to allow for encryption
        await saveNote(slug, newContent, hasPassword ? currentPassword : '');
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
  }, [slug, toast, isAuthenticated, hasPassword, currentPassword]);

  const handleContentChange = useCallback((newContent: string) => {
    if (!isAuthenticated) return;
    setIsTyping(true);
    setContent(newContent);
    
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    debounceTimeout.current = setTimeout(() => {
      saveContent(newContent);
    }, 500);
  }, [saveContent, isAuthenticated]);

  const handlePasswordSubmit = async (passwordAttempt: string) => {
    const noteContent = await getNoteWithPassword(slug, passwordAttempt);
    if (noteContent !== null) {
      setContent(noteContent);
      setCurrentPassword(passwordAttempt);
      setNeedsPassword(false);
      setIsAuthenticated(true);
      toast({
        title: "Success!",
        description: "Note unlocked.",
      });
    } else {
      toast({
        variant: "destructive",
        title: "Incorrect Password",
        description: "Please try again.",
      });
    }
  };

  const handleSetPassword = async () => {
    // We pass the current content so it can be re-encrypted with the new password
    await setPassword(slug, password);
    setHasPassword(!!password);
    setCurrentPassword(password);
    setPasswordState('');
    toast({
        title: hasPassword ? "Password Updated!" : "Password Set!",
        description: hasPassword ? "Your note's password has been updated." : "Your note is now password protected.",
    });
  };
  
  const handleRemovePassword = async () => {
    // We pass the current content so it can be saved as plaintext
    await setPassword(slug);
    setHasPassword(false);
    setCurrentPassword('');
    toast({
        title: "Password Removed!",
        description: "Your note is no longer password protected.",
    });
  };
  
  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: "Copied to clipboard!",
      description: "You can now share this note's URL.",
    });
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({
      title: "Downloading note...",
      description: `Your note "${slug}" is being downloaded as an HTML file.`,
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

  const handleDuplicate = async () => {
    if (!duplicateSlug) return;
    // Pass the current (decrypted) content to the duplicate function
    const res = await duplicateNote(slug, duplicateSlug, content);
    if (res.success) {
      toast({
        title: "Note duplicated!",
        description: `Created a copy at "${duplicateSlug}".`,
      });
      router.push(`/${duplicateSlug}`);
    } else {
      toast({
        variant: "destructive",
        title: "Error duplicating note",
        description: res.message || "Could not create a copy of the note.",
      });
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
            <Button variant="ghost" size="icon" title="Rename Note" disabled={!isAuthenticated}>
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
            <Button 
              variant="ghost" 
              size="icon" 
              title="Duplicate Note" 
              disabled={!isAuthenticated}
              onClick={() => setDuplicateSlug(`${slug}-${generateRandomString()}`)}
            >
              <Copy className="h-5 w-5" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Duplicate Note</AlertDialogTitle>
              <AlertDialogDescription>
                Enter a name for the new copy of your note.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input 
              value={duplicateSlug} 
              onChange={(e) => setDuplicateSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && handleDuplicate()}
            />
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDuplicate}>Duplicate</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" title={hasPassword ? "Manage Password" : "Set Password"} disabled={!isAuthenticated}>
                {hasPassword ? <Lock className="h-5 w-5 text-primary" /> : <Unlock className="h-5 w-5" />}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{hasPassword ? "Manage Password" : "Set a Password"}</AlertDialogTitle>
                <AlertDialogDescription>
                  {hasPassword ? "You can update or remove the password for this note." : "Protect this note with a password. Anyone with the link will need the password to view it."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <Input 
                type="password"
                placeholder="Enter new password"
                value={password}
                onChange={(e) => setPasswordState(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSetPassword()}
              />
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setPasswordState('')}>Cancel</AlertDialogCancel>
                {hasPassword && <AlertDialogAction onClick={handleRemovePassword} variant="destructive">Remove Password</AlertDialogAction>}
                <AlertDialogAction onClick={handleSetPassword} disabled={!password}>
                  {hasPassword ? "Update Password" : "Set Password"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon" title="Delete Note" disabled={!isAuthenticated}>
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
        <Button variant="ghost" size="icon" onClick={handleDownload} title="Download Note" disabled={!isAuthenticated}>
          <Download className="h-5 w-5" />
        </Button>
        <div className="flex-grow"></div>
        <ThemeToggle />
        <div className="relative" title="You are online">
          <Users className="h-5 w-5 text-muted-foreground"/>
          <span className="absolute -top-1 -right-1 block h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-background"></span>
        </div>
      </aside>

      <main className="flex-1 w-full flex flex-col py-8 px-4 sm:px-8 bg-background">
        <div className="w-full mx-auto flex-1 flex flex-col">
          {isLoading ? (
            <div className="space-y-4 pt-4">
              <Skeleton className="h-8 w-1/4" />
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : needsPassword ? (
            <PasswordPrompt onPasswordSubmit={handlePasswordSubmit} />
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
