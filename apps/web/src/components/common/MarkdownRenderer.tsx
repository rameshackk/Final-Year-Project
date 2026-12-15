import React, { useState } from 'react';
import { Check, Copy, Code2, Sparkles, Lightbulb, AlertTriangle, BookOpen } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  if (!content) return null;

  const parts = parseMarkdownBlocks(content);

  return (
    <div className={`space-y-3.5 leading-relaxed text-slate-800 dark:text-slate-200 ${className}`}>
      {parts.map((part, index) => {
        if (part.type === 'code') {
          return <CodeBlock key={index} code={part.content} language={part.language || 'typescript'} />;
        }
        return <TextBlock key={index} content={part.content} />;
      })}
    </div>
  );
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative my-3.5 rounded-xl overflow-hidden border border-slate-700/80 bg-[#0f172a] text-slate-100 shadow-md">
      {/* Code Header Bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#1e293b] border-b border-slate-700/60 text-[11px] text-slate-400 font-mono">
        <div className="flex items-center space-x-2">
          <div className="flex space-x-1.5 mr-1">
            <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <Code2 className="w-3.5 h-3.5 text-teal-400 ml-1" />
          <span className="uppercase font-semibold tracking-wider text-[10px] text-slate-300">
            {language}
          </span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center space-x-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all text-[11px] font-medium border border-slate-600/50 shadow-sm"
          title="Copy code to clipboard"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-semibold">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Code</span>
            </>
          )}
        </button>
      </div>

      {/* Code Body */}
      <div className="p-4 overflow-x-auto font-mono text-[12px] leading-relaxed select-text">
        <pre className="text-emerald-300">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}

function TextBlock({ content }: { content: string }) {
  const lines = content.split('\n');

  return (
    <div className="space-y-2.5">
      {lines.map((line, idx) => {
        const trimmed = line.trim();

        // Empty line
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }

        // Horizontal Rule
        if (trimmed === '---' || trimmed === '***') {
          return <hr key={idx} className="my-3.5 border-slate-200/80 dark:border-slate-800" />;
        }

        // H3 Heading (###)
        if (trimmed.startsWith('### ')) {
          const title = trimmed.replace(/^###\s+/, '');
          const isPitfall = title.includes('Pitfall') || title.includes('Anti-Pattern') || title.includes('⚠️');
          const isCode = title.includes('Code') || title.includes('Example') || title.includes('🛠️');
          const isConcept = title.includes('Concept') || title.includes('Intuition') || title.includes('💡');
          const isCheck = title.includes('Knowledge') || title.includes('Check') || title.includes('🧠');

          return (
            <div
              key={idx}
              className="font-display font-bold text-sm text-ink mt-4 pt-1 flex items-center space-x-2"
            >
              <div className="w-6 h-6 rounded-md bg-teal-50 dark:bg-teal-950/50 border border-teal-600/20 flex items-center justify-center shrink-0 text-teal-700 dark:text-teal-400">
                {isPitfall ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                ) : isCode ? (
                  <Code2 className="w-3.5 h-3.5 text-teal-600" />
                ) : isConcept ? (
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                ) : isCheck ? (
                  <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                ) : (
                  <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                )}
              </div>
              <span className="text-ink font-semibold">{formatInlineMarkdown(title)}</span>
            </div>
          );
        }

        // H2 Heading (##)
        if (trimmed.startsWith('## ')) {
          const title = trimmed.replace(/^##\s+/, '');
          return (
            <h3
              key={idx}
              className="font-display font-bold text-base text-ink mt-5 pt-1 border-b border-slate-200 dark:border-slate-800 pb-1.5"
            >
              {formatInlineMarkdown(title)}
            </h3>
          );
        }

        // Blockquote (> ...)
        if (trimmed.startsWith('> ')) {
          const quoteText = trimmed.replace(/^>\s+/, '');
          return (
            <div
              key={idx}
              className="p-3.5 my-2.5 rounded-xl bg-gradient-to-r from-teal-50/80 to-teal-50/20 dark:from-teal-950/30 dark:to-transparent border-l-4 border-teal-600 text-xs text-ink leading-relaxed shadow-sm flex items-start space-x-2.5"
            >
              <div className="w-5 h-5 rounded-full bg-teal-100 dark:bg-teal-900/60 flex items-center justify-center shrink-0 mt-0.5 text-teal-700 dark:text-teal-300 font-bold text-[10px]">
                ✦
              </div>
              <div className="flex-1 italic text-slate-800 dark:text-slate-200">
                {formatInlineMarkdown(quoteText)}
              </div>
            </div>
          );
        }

        // Bullet Point (- or * or 1.)
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          const bulletText = trimmed.replace(/^[-*]\s+/, '');
          return (
            <div key={idx} className="flex items-start space-x-2.5 text-xs text-slate-800 dark:text-slate-200 pl-1">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-600 mt-2 shrink-0 shadow-sm" />
              <div className="flex-1 leading-relaxed">{formatInlineMarkdown(bulletText)}</div>
            </div>
          );
        }

        // Numbered List Item (1. 2. etc.)
        const matchNum = trimmed.match(/^(\d+)\.\s+(.*)/);
        if (matchNum) {
          return (
            <div key={idx} className="flex items-start space-x-2 text-xs text-slate-800 dark:text-slate-200 pl-1">
              <span className="font-semibold text-teal-700 dark:text-teal-400 text-[11px] shrink-0 min-w-[18px] mt-0.5">
                {matchNum[1]}.
              </span>
              <div className="flex-1 leading-relaxed">{formatInlineMarkdown(matchNum[2])}</div>
            </div>
          );
        }

        // Normal Paragraph
        return (
          <p key={idx} className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
            {formatInlineMarkdown(line)}
          </p>
        );
      })}
    </div>
  );
}

/**
 * Parses inline markdown: **bold**, `code`, *italic*
 */
function formatInlineMarkdown(text: string): React.ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);

  return tokens.map((token, i) => {
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded-md bg-slate-200/90 dark:bg-slate-800 text-teal-800 dark:text-teal-300 font-mono text-[11px] font-semibold border border-slate-300/50 dark:border-slate-700/50"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={i} className="font-bold text-ink">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={i} className="italic text-slate">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={i}>{token}</React.Fragment>;
  });
}

interface BlockPart {
  type: 'text' | 'code';
  content: string;
  language?: string;
}

function parseMarkdownBlocks(content: string): BlockPart[] {
  const parts: BlockPart[] = [];
  const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        type: 'text',
        content: content.substring(lastIndex, match.index),
      });
    }

    parts.push({
      type: 'code',
      language: match[1] || 'text',
      content: match[2].trim(),
    });

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    parts.push({
      type: 'text',
      content: content.substring(lastIndex),
    });
  }

  return parts;
}
