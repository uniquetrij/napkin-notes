'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { cn } from '@/lib/utils';
import EditorToolbar from './toolbar';

interface EditorProps {
  content: string;
  onChange: (content: string) => void;
  className?: string;
}

const Editor: React.FC<EditorProps> = ({ content, onChange, className }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isTextWrap, setIsTextWrap] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [lineCount, setLineCount] = useState(1);

  // To prevent re-rendering on every content change from user input
  const isUserTyping = useRef(false);

  const updateLineCount = useCallback(() => {
    const editor = editorRef.current;
    if (editor) {
        // A simple way to count lines is to count the block-level children.
        // This is more stable than trying to calculate visual lines with wrapping.
        const lines = editor.querySelectorAll('p, h1, h2, h3, blockquote, pre, li');
        // Ensure at least 1 line is always shown.
        setLineCount(Math.max(1, lines.length));
    }
  }, []);

  const syncScroll = useCallback(() => {
    const editor = editorRef.current;
    const ruler = rulerRef.current;
    if (editor && ruler) {
      ruler.scrollTop = editor.scrollTop;
    }
  }, []);


  useEffect(() => {
    const editor = editorRef.current;
    if (editor && !isUserTyping.current && editor.innerHTML !== content) {
      editor.innerHTML = content;
      updateLineCount();
    }
    if(isUserTyping.current) {
        isUserTyping.current = false;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content]);


  useEffect(() => {
      const editor = editorRef.current;
      if (!editor) return;

      editor.addEventListener('scroll', syncScroll);
      
      const observer = new MutationObserver(() => {
        updateLineCount();
        syncScroll();
      });

      observer.observe(editor, {
          childList: true,
          subtree: true,
          characterData: true,
      });

      // Initial sync
      updateLineCount();
      syncScroll();

      return () => {
        editor.removeEventListener('scroll', syncScroll);
        observer.disconnect();
      }
  }, [syncScroll, updateLineCount]);


  const handleInput = () => {
    if (editorRef.current) {
      isUserTyping.current = true;
      onChange(editorRef.current.innerHTML);
      updateLineCount();
    }
  };
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Ensure Enter key creates a new paragraph for consistent line counting
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        document.execCommand('insertParagraph');
    }
  };


  const handleClear = () => {
    if (editorRef.current) {
      editorRef.current.innerHTML = '<p><br></p>'; // Start with a clean paragraph
      handleInput();
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const insertFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (readEvent) => {
      const dataUrl = readEvent.target?.result;
      if (typeof dataUrl !== 'string' || !editorRef.current) return;
      
      editorRef.current.focus();

      let element: HTMLElement;
      if (file.type.startsWith('image/')) {
        const img = document.createElement('img');
        img.src = dataUrl;
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
        img.style.borderRadius = '0.5rem';
        element = img;
      } else if (file.type.startsWith('video/')) {
        const video = document.createElement('video');
        video.src = dataUrl;
        video.controls = true;
        video.style.maxWidth = '100%';
        video.style.borderRadius = '0.5rem';
        element = video;
      } else {
        // For other documents, create a downloadable link
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = file.name;
        link.textContent = `Download ${file.name}`;
        link.className = 'inline-flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground';
        element = link;
      }
      
      // Use execCommand to insert the element at the cursor position
      document.execCommand('insertHTML', false, element.outerHTML);
      
      // Trigger onChange after the DOM has been updated
      handleInput();
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      for (const file of Array.from(files)) {
        insertFile(file);
      }
    }
  };

  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      for (const file of Array.from(files)) {
        insertFile(file);
      }
    }
    // Reset file input to allow selecting the same file again
    if(fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={cn("flex flex-col h-full bg-card relative", className)}>
       {isDragging && (
        <div className="absolute inset-0 bg-primary/10 border-2 border-dashed border-primary rounded-lg flex items-center justify-center pointer-events-none z-10">
          <p className="text-primary font-semibold">Drop file to upload</p>
        </div>
      )}
      <EditorToolbar 
        onWrapTextToggle={() => setIsTextWrap(!isTextWrap)} 
        isTextWrap={isTextWrap}
        onAttachFile={triggerFileSelect}
        onClear={handleClear}
      />
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileSelection}
        className="hidden" 
        multiple
        accept="image/*,video/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
      />
      <div className="flex flex-1 relative">
        <div
          ref={rulerRef}
          aria-hidden="true"
          className="w-12 flex-shrink-0 select-none overflow-hidden bg-muted/30"
        >
            <div
                className="w-full h-full bg-repeat-y"
                style={{
                    backgroundImage: `linear-gradient(
                        to bottom,
                        hsl(var(--border)) 1px,
                        transparent 1px,
                        transparent 0.84rem,
                        hsl(var(--border)) 0.84rem,
                        transparent 0.85rem,
                        transparent 1.69rem,
                        hsl(var(--border)) 1.69rem,
                        transparent 1.7rem
                    )`,
                    backgroundSize: '100% 1.7rem',
                    paddingTop: '0.85rem'
                }}
            >
                {Array.from({ length: lineCount }).map((_, i) => (
                    <div key={i} className="relative text-right pr-1 font-mono text-xs text-muted-foreground" style={{height: '1.7rem'}}>
                       {i+1}
                    </div>
                ))}
            </div>
        </div>

        <div
          ref={editorRef}
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          contentEditable
          suppressContentEditableWarning
          className={cn(
            "prose prose-slate dark:prose-invert max-w-none flex-1 p-4 focus:outline-none overflow-y-auto",
            "prose-p:my-0 prose-h1:my-0 prose-h2:my-0 prose-h3:my-0 prose-blockquote:my-0 prose-ul:my-0 prose-ol:my-0 prose-pre:my-0 prose-p:min-h-[1.7rem]",
            !isTextWrap && "whitespace-pre",
            isDragging && 'opacity-50'
          )}
          style={{ minHeight: '500px', lineHeight: '1.7rem' }}
          data-placeholder="Start writing or drop a file..."
        >
        </div>
      </div>
    </div>
  );
};

export default Editor;
