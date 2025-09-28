'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Wand2 } from 'lucide-react';
import { Logo } from '@/components/logo';

// a-z, 0-9, -
const generateSlug = () => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export default function Home() {
  const router = useRouter();
  const [slug, setSlug] = useState('');

  const handleGoToNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (slug) {
      router.push(`/${slug}`);
    }
  };

  const handleCreateNew = () => {
    const newSlug = generateSlug();
    router.push(`/${newSlug}`);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-background">
      <div className="flex flex-col items-center text-center mb-12">
        <Logo />
        <h1 className="text-5xl font-headline font-bold mt-4 text-foreground">Fleeting Quill</h1>
        <p className="mt-2 text-lg text-muted-foreground max-w-md">
          Your collaborative canvas for instant ideas. Real-time, shareable, and AI-enhanced.
        </p>
      </div>

      <Card className="w-full max-w-md shadow-lg">
        <CardHeader>
          <CardTitle className="font-headline">Jump into a note</CardTitle>
          <CardDescription>Enter a note name to join or create a new one.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGoToNote} className="space-y-4">
            <div className="relative">
              <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="my-brilliant-idea"
                className="pl-10"
              />
            </div>
            <Button type="submit" className="w-full" disabled={!slug}>
              Go to Note
            </Button>
          </form>
          <div className="relative my-4 flex items-center">
            <div className="flex-grow border-t border-border"></div>
            <span className="flex-shrink mx-4 text-sm text-muted-foreground">OR</span>
            <div className="flex-grow border-t border-border"></div>
          </div>
          <Button variant="secondary" className="w-full" onClick={handleCreateNew}>
            <Wand2 className="mr-2 h-4 w-4" />
            Create a New Note
          </Button>
        </CardContent>
      </Card>
      <footer className="mt-12 text-center text-sm text-muted-foreground">
        <p>&copy; {new Date().getFullYear()} Fleeting Quill. All rights reserved.</p>
      </footer>
    </main>
  );
}
