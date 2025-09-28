'use client';

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import EditorToolbar from './toolbar';

interface EditorProps {
  content: string;
  onChange: (content: string) => void;
  className?: string;
}

const Editor: React.FC<EditorProps> = ({ content, onChange, className }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  
  // To prevent re-rendering on every content change from user input
  const isUserTyping = useRef(false);

  useEffect(() => {
    const editor = editorRef.current;
    if (editor && !isUserTyping.current) {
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

  return (
    <div className={cn("flex flex-col h-full bg-card rounded-lg border shadow-sm", className)}>
      <EditorToolbar />
      <div
        ref={editorRef}
        onInput={handleInput}
        contentEditable
        suppressContentEditableWarning
        className="prose prose-slate dark:prose-invert max-w-none flex-1 p-6 rounded-b-lg focus:outline-none"
        style={{ minHeight: '500px' }}
        data-placeholder="Start writing..."
        dangerouslySetInnerHTML={{ __html: content }}
      >
      </div>
    </div>
  );
};

export default Editor;
