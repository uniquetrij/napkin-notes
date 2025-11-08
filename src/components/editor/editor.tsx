'use client';

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import EditorToolbar from './toolbar';

interface EditorProps {
  content: string;
  onChange: (content: string) => void;
  className?: string;
}

const Editor: React.FC<EditorProps> = ({ content, onChange, className }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isTextWrap, setIsTextWrap] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  
  // To prevent re-rendering on every content change from user input
  const isUserTyping = useRef(false);

  useEffect(() => {
    const editor = editorRef.current;
    if (editor && !isUserTyping.current && editor.innerHTML !== content) {
      editor.innerHTML = content;
    }
    if(isUserTyping.current) {
        isUserTyping.current = false;
    }
  }, [content]);

  const handleInput = () => {
    if (editorRef.current) {
      isUserTyping.current = true;
      onChange(editorRef.current.innerHTML);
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

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      for (const file of Array.from(files)) {
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = (readEvent) => {
            const dataUrl = readEvent.target?.result;
            if (typeof dataUrl === 'string' && editorRef.current) {
               // Create an image element and insert it
              const img = document.createElement('img');
              img.src = dataUrl;
              img.style.maxWidth = '100%';
              img.style.height = 'auto';
              img.style.borderRadius = '0.5rem';

              // Ensure the editor is focused before inserting
              editorRef.current.focus();

              // Use execCommand to insert the image at the cursor position
              document.execCommand('insertHTML', false, img.outerHTML);

              // Trigger onChange after the DOM has been updated
              handleInput();
            }
          };
          reader.readAsDataURL(file);
        }
      }
    }
  };


  return (
    <div className={cn("flex flex-col h-full bg-card rounded-lg border shadow-sm relative", className)}>
       {isDragging && (
        <div className="absolute inset-0 bg-primary/10 border-2 border-dashed border-primary rounded-lg flex items-center justify-center pointer-events-none z-10">
          <p className="text-primary font-semibold">Drop image to upload</p>
        </div>
      )}
      <EditorToolbar onWrapTextToggle={() => setIsTextWrap(!isTextWrap)} isTextWrap={isTextWrap} />
      <div
        ref={editorRef}
        onInput={handleInput}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        contentEditable
        suppressContentEditableWarning
        className={cn(
          "prose prose-slate dark:prose-invert max-w-none flex-1 p-6 rounded-b-lg focus:outline-none",
          !isTextWrap && "whitespace-pre",
           isDragging && 'opacity-50'
        )}
        style={{ minHeight: '500px' }}
        data-placeholder="Start writing or drop an image..."
      >
      </div>
    </div>
  );
};

export default Editor;
