
'use client';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Bold, Italic, Underline, Strikethrough, List, ListOrdered, Quote, Code, Heading1, Heading2, Heading3, WrapText, Subscript, Superscript, Indent, Outdent, Minus, RemoveFormatting, Paperclip, Link, Undo, Redo, X
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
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

interface EditorToolbarProps {
    onWrapTextToggle: () => void;
    isTextWrap: boolean;
    onAttachFile: () => void;
    onClear: () => void;
}

const EditorToolbar = ({ onWrapTextToggle, isTextWrap, onAttachFile, onClear }: EditorToolbarProps) => {
  const execCmd = (command: string, value?: string) => {
    document.execCommand(command, false, value);
  };

  const handleLink = () => {
    const url = prompt('Enter the URL');
    if (url) {
      execCmd('createLink', url);
    }
  };

  const handleClearFormatting = () => {
    execCmd('removeFormat');
    // 'removeFormat' doesn't reliably handle block elements like headings,
    // so we explicitly convert them back to paragraphs.
    execCmd('formatBlock', 'p');
  };

  const historyCommands = [
    { icon: Undo, cmd: 'undo', name: 'Undo' },
    { icon: Redo, cmd: 'redo', name: 'Redo' },
  ];

  const inlineCommands = [
    { icon: Bold, cmd: 'bold', name: 'Bold' },
    { icon: Italic, cmd: 'italic', name: 'Italic' },
    { icon: Underline, cmd: 'underline', name: 'Underline' },
    { icon: Strikethrough, cmd: 'strikethrough', name: 'Strikethrough' },
    { icon: Superscript, cmd: 'superscript', name: 'Superscript' },
    { icon: Subscript, cmd: 'subscript', name: 'Subscript' },
  ];

  const blockCommands = [
    { icon: Heading1, cmd: 'formatBlock', val: 'h1', name: 'Heading 1'},
    { icon: Heading2, cmd: 'formatBlock', val: 'h2', name: 'Heading 2'},
    { icon: Heading3, cmd: 'formatBlock', val: 'h3', name: 'Heading 3'},
    { icon: List, cmd: 'insertUnorderedList', name: 'Bullet List' },
    { icon: ListOrdered, cmd: 'insertOrderedList', name: 'Numbered List' },
    { icon: Quote, cmd: 'formatBlock', val: 'blockquote', name: 'Quote' },
    { icon: Code, cmd: 'formatBlock', val: 'pre', name: 'Code Block' },
    { icon: Outdent, cmd: 'outdent', name: 'Outdent' },
    { icon: Indent, cmd: 'indent', name: 'Indent' },
    { icon: Minus, cmd: 'insertHorizontalRule', name: 'Horizontal Rule' },
  ];
  
  const insertCommands = [
    { icon: Link, cmd: 'createLink', name: 'Insert Link', action: handleLink },
    { icon: Paperclip, cmd: 'attachFile', name: 'Attach File', action: onAttachFile },
  ];
  
  const utilityCommands = [
    { icon: RemoveFormatting, cmd: 'removeFormat', name: 'Clear Formatting', action: handleClearFormatting },
  ];

  const TooltipButton = ({ command, children }: { command?: {icon: React.ElementType, name: string, cmd?: string, val?: string}, children: React.ReactNode }) => (
    <Tooltip>
      <TooltipTrigger asChild>
        {children}
      </TooltipTrigger>
      <TooltipContent>
        <p>{command?.name}</p>
      </TooltipContent>
    </Tooltip>
  );

  return (
    <TooltipProvider>
      <div className="p-2 border-b bg-transparent flex items-center gap-1 flex-wrap">
        {historyCommands.map(c => (
          <TooltipButton key={c.cmd} command={c}>
            <Button variant="ghost" size="icon" onClick={() => execCmd(c.cmd)} aria-label={c.name}>
              <c.icon className="h-4 w-4" />
            </Button>
          </TooltipButton>
        ))}
        <Separator orientation="vertical" className="h-6 mx-1" />
        {inlineCommands.map(c => (
          <TooltipButton key={c.cmd} command={c}>
            <Button variant="ghost" size="icon" onClick={() => execCmd(c.cmd)} aria-label={c.name}>
              <c.icon className="h-4 w-4" />
            </Button>
          </TooltipButton>
        ))}
        <Separator orientation="vertical" className="h-6 mx-1" />
        {blockCommands.map(c => (
           <TooltipButton key={c.name} command={c}>
            <Button variant="ghost" size="icon" onClick={() => execCmd(c.cmd, c.val)} aria-label={c.name}>
              <c.icon className="h-4 w-4" />
            </Button>
          </TooltipButton>
        ))}
        <Separator orientation="vertical" className="h-6 mx-1" />
        {insertCommands.map(c => (
          <TooltipButton key={c.cmd} command={c}>
            <Button variant="ghost" size="icon" onClick={c.action} aria-label={c.name}>
              <c.icon className="h-4 w-4" />
            </Button>
          </TooltipButton>
        ))}
        <Separator orientation="vertical" className="h-6 mx-1" />
        {utilityCommands.map(c => (
          <TooltipButton key={c.cmd} command={c}>
            <Button variant="ghost" size="icon" onClick={c.action || (() => execCmd(c.cmd))} aria-label={c.name}>
              <c.icon className="h-4 w-4" />
            </Button>
          </TooltipButton>
        ))}
        <AlertDialog>
          <TooltipButton command={{name: 'Clear All Content', icon: X}}>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Clear All Content">
                  <X className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
          </TooltipButton>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently clear all content from the editor.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onClear}>Continue</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <TooltipButton command={{name: 'Toggle Text Wrap', icon: WrapText}}>
            <Button variant={isTextWrap ? "secondary" : "ghost"} size="icon" onClick={onWrapTextToggle} aria-label="Toggle Text Wrap">
                <WrapText className="h-4 w-4" />
            </Button>
        </TooltipButton>
      </div>
    </TooltipProvider>
  );
};

export default EditorToolbar;
