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
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isTextWrap, setIsTextWrap] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [lineCount, setLineCount] = useState(1);

  // To prevent re-rendering on every content change from user input
  const isUserTyping = useRef(false);

  const updateLineNumbers = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;

    // This logic counts direct child block-level elements of the editor.
    // It's more stable than trying to calculate wrapped lines.
    const childNodes = editor.childNodes;
    let count = 0;
    if (childNodes.length === 0) {
      count = 1;
    } else {
        childNodes.forEach(node => {
            // Count element nodes and non-empty text nodes that are direct children
            if (node.nodeType === Node.ELEMENT_NODE) {
                count++;
            } else if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim() !== '') {
                count++;
            }
        });
    }

    // A special case for a single <p><br></p> which means one empty line.
    if (childNodes.length === 1 && (childNodes[0] as HTMLElement).tagName === 'P' && ((childNodes[0] as HTMLElement).innerHTML === '<br>' || (childNodes[0] as HTMLElement).innerHTML === '')) {
      count = 1;
    }


    setLineCount(Math.max(1, count));

    if (lineNumbersRef.current) {
        lineNumbersRef.current.scrollTop = editor.scrollTop;
    }
  }, []);


  useEffect(() => {
    const editor = editorRef.current;
    if (editor && !isUserTyping.current && editor.innerHTML !== content) {
      editor.innerHTML = content;
      updateLineNumbers();
    }
    if(isUserTyping.current) {
        isUserTyping.current = false;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content]);


  useEffect(() => {
      const editor = editorRef.current;
      if (!editor) return;

      const observer = new MutationObserver(() => {
          updateLineNumbers();
      });

      observer.observe(editor, {
          childList: true,
          subtree: true,
          characterData: true,
      });
      
      const handleScroll = () => {
        if (lineNumbersRef.current) {
            lineNumbersRef.current.scrollTop = editor.scrollTop;
        }
      };
      
      editor.addEventListener('scroll', handleScroll);
      
      // Initial update
      updateLineNumbers();

      return () => {
        observer.disconnect();
        editor.removeEventListener('scroll', handleScroll);
      }
  }, [updateLineNumbers]);


  const handleInput = () => {
    if (editorRef.current) {
      isUserTyping.current = true;
      onChange(editorRef.current.innerHTML);
      updateLineNumbers();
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
          ref={lineNumbersRef}
          className="w-12 font-mono text-right pr-3 py-[1.125rem] text-muted-foreground select-none bg-muted/30 overflow-hidden"
          aria-hidden="true"
          style={{ lineHeight: '1.7rem' }}
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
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
            "prose-p:my-0 prose-h1:my-0 prose-h2:my-0 prose-h3:my-0 prose-blockquote:my-0 prose-ul:my-0 prose-ol:my-0 prose-pre:my-0",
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

    