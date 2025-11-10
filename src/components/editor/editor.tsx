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
  const fileInputRef = useRef<HTMLInputElement>(null);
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

  const handleClear = () => {
    if (editorRef.current) {
      editorRef.current.innerHTML = '';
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
    <div className={cn("flex flex-col h-full bg-card rounded-lg border shadow-sm relative", className)}>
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
        data-placeholder="Start writing or drop a file..."
      >
      </div>
    </div>
  );
};

export default Editor;
