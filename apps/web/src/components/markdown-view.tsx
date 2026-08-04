import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type Props = {
  content: string;
  className?: string;
};

export function MarkdownView({ content, className = '' }: Props) {
  const markdown = stripYamlFrontmatter(content);
  return (
    <div
      className={`markdown-view space-y-3 text-sm leading-relaxed [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:text-lg [&_h2]:font-medium [&_h3]:text-base [&_h3]:font-medium [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-separator [&_pre]:bg-default [&_pre]:p-3 [&_pre]:text-xs [&_code]:rounded [&_code]:bg-default [&_code]:px-1 [&_a]:underline ${className}`}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
    </div>
  );
}

function stripYamlFrontmatter(markdown: string): string {
  const trimmed = markdown.replace(/^\uFEFF/, '');
  if (!trimmed.startsWith('---')) return trimmed;
  const end = trimmed.indexOf('\n---', 3);
  if (end === -1) return trimmed;
  let body = trimmed.slice(end + 4);
  if (body.startsWith('\r\n')) body = body.slice(2);
  else if (body.startsWith('\n')) body = body.slice(1);
  return body;
}
