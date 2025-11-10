'use client';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Bold, Italic, Underline, Strikethrough, List, ListOrdered, Quote, Code, Heading1, Heading2, Heading3, WrapText, Subscript, Superscript, Indent, Outdent, Minus, RemoveFormatting, Paperclip, Link
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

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

  const commands = [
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
  ];
  
  const utilityCommands = [
    { icon: Outdent, cmd: 'outdent', name: 'Outdent' },
    { icon: Indent, cmd: 'indent', name: 'Indent' },
    { icon: Minus, cmd: 'insertHorizontalRule', name: 'Horizontal Rule' },
    { icon: RemoveFormatting, cmd: 'removeFormat', name: 'Clear Formatting'},
  ]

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
        {commands.map(c => (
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
        {utilityCommands.map(c => (
          <TooltipButton key={c.cmd} command={c}>
            <Button variant="ghost" size="icon" onClick={() => execCmd(c.cmd)} aria-label={c.name}>
              <c.icon className="h-4 w-4" />
            </Button>
          </TooltipButton>
        ))}
         <TooltipButton command={{name: 'Clear All Content'}}>
            <Button variant="ghost" size="icon" onClick={onClear} aria-label="Clear All Content">
                <RemoveFormatting className="h-4 w-4" />
            </Button>
        </TooltipButton>
        <Separator orientation="vertical" className="h-6 mx-1" />
         <TooltipButton command={{name: 'Attach file'}}>
            <Button variant="ghost" size="icon" onClick={onAttachFile} aria-label="Attach file">
                <Paperclip className="h-4 w-4" />
            </Button>
        </TooltipButton>
         <TooltipButton command={{name: 'Insert link'}}>
            <Button variant="ghost" size="icon" onClick={handleLink} aria-label="Insert link">
                <Link className="h-4 w-4" />
            </Button>
        </TooltipButton>
        <TooltipButton command={{name: 'Toggle Text Wrap'}}>
            <Button variant={isTextWrap ? "secondary" : "ghost"} size="icon" onClick={onWrapTextToggle} aria-label="Toggle Text Wrap">
                <WrapText className="h-4 w-4" />
            </Button>
        </TooltipButton>
      </div>
    </TooltipProvider>
  );
};

export default EditorToolbar;
