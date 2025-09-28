'use client';

import React, { useEffect } from 'react';
import { cn } from '@/lib/utils';
import EditorToolbar from './toolbar';

interface EditorProps {
  content: string;
  onChange: (content: string) => void;
  className?: string;
  editorRef: React.MutableRefObject<HTMLDivElement | null>;
}

const Editor: React.FC<EditorProps> = ({ content, onChange, className, editorRef }) => {

  useEffect(() => {
    const editor = editorRef.current;
    if (editor && content !== editor.innerHTML) {
      const selection = window.getSelection();
      const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
      const startOffset = range ? range.startOffset : 0;

      editor.innerHTML = content;
      
      // Attempt to restore cursor position
      if (range && editor.firstChild) {
        try {
          const newRange = document.createRange();
          const node = editor.firstChild.childNodes[0] || editor.firstChild;
          const newOffset = Math.min(startOffset, node.textContent?.length || 0);
          newRange.setStart(node, newOffset);
          newRange.collapse(true);
          selection?.removeAllRanges();
          selection?.addRange(newRange);
        } catch (e) {
          // Fallback if cursor restoration fails
          editor.focus();
        }
      }
    }
  }, [content, editorRef]);

  const handleInput = () => {
    if (editorRef.current) {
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
      >
      </div>
    </div>
  );
};

export default Editor;
