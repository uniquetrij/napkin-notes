'use client';

import { useEffect, useState } from 'react';
import { useDebounce } from '@/hooks/use-debounce';
import { suggestContextualFormatting, SuggestContextualFormattingOutput } from '@/ai/flows/suggest-contextual-formatting';
import { suggestRelatedResources, SuggestRelatedResourcesOutput } from '@/ai/flows/suggest-related-resources';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Lightbulb, Loader2 } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';

interface AiSuggestionsProps {
  content: string;
}

const AiSuggestions: React.FC<AiSuggestionsProps> = ({ content }) => {
  const [formattingSuggestions, setFormattingSuggestions] = useState<SuggestContextualFormattingOutput | null>(null);
  const [resourceSuggestions, setResourceSuggestions] = useState<SuggestRelatedResourcesOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Create a temporary div to strip HTML for the AI prompt
  const getCleanContent = (html: string) => {
    if (typeof window === 'undefined') return '';
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || '';
  }

  const cleanContent = getCleanContent(content);
  const debouncedContent = useDebounce(cleanContent, 2000);

  useEffect(() => {
    if (!debouncedContent || debouncedContent.trim().length < 50) {
      setFormattingSuggestions(null);
      setResourceSuggestions(null);
      return;
    }

    const getSuggestions = async () => {
      setIsLoading(true);
      try {
        const [formatting, resources] = await Promise.all([
          suggestContextualFormatting({ text: debouncedContent }),
          suggestRelatedResources({ content: debouncedContent }),
        ]);
        setFormattingSuggestions(formatting);
        setResourceSuggestions(resources);
      } catch (error) {
        console.error("AI suggestion error:", error);
      } finally {
        setIsLoading(false);
      }
    };

    getSuggestions();
  }, [debouncedContent]);

  const hasSuggestions = (formattingSuggestions?.suggestions?.length ?? 0) > 0 || (resourceSuggestions?.resources?.length ?? 0) > 0;

  return (
    <div className="p-4 h-full">
      <div className="h-full flex flex-col">
        <header className="flex flex-row items-center gap-2 p-2">
            <Lightbulb className="h-5 w-5 text-primary" />
            <h3 className="font-headline text-lg font-semibold">AI Suggestions</h3>
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
        </header>
        <div className="flex-1 overflow-y-auto">
          {!hasSuggestions && !isLoading && (
            <div className="text-center text-muted-foreground mt-8 px-4">
              <p className="text-sm">Start writing and AI-powered suggestions will appear here to help you enhance your content.</p>
            </div>
          )}
          {isLoading && !hasSuggestions && (
            <div className='space-y-4 p-2'>
                <Skeleton className='h-10 w-full' />
                <Skeleton className='h-20 w-full' />
                <Skeleton className='h-10 w-full' />
                <Skeleton className='h-20 w-full' />
            </div>
          )}
          {hasSuggestions && (
            <Accordion type="multiple" defaultValue={['formatting', 'resources']} className="w-full">
              {formattingSuggestions?.suggestions && formattingSuggestions.suggestions.length > 0 && (
                <AccordionItem value="formatting">
                  <AccordionTrigger className="px-2">Formatting Ideas</AccordionTrigger>
                  <AccordionContent>
                    <ul className="list-disc space-y-2 pl-8 text-sm text-muted-foreground">
                      {formattingSuggestions.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              )}
              {resourceSuggestions?.resources && resourceSuggestions.resources.length > 0 && (
                <AccordionItem value="resources">
                  <AccordionTrigger className="px-2">Related Resources</AccordionTrigger>
                  <AccordionContent>
                    <ul className="list-disc space-y-2 pl-8 text-sm">
                      {resourceSuggestions.resources.map((r, i) => (
                        <li key={i}>
                          <a href={r} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{r}</a>
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              )}
            </Accordion>
          )}
        </div>
      </div>
    </div>
  );
};

export default AiSuggestions;
