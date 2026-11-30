import ReactMarkdown from "react-markdown";

// renders dealer-written Markdown safely: raw HTML is never passed through
export function Markdown({ children }: { children: string }) {
  return (
    <div className="flex max-w-3xl flex-col gap-4 leading-relaxed [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-lg [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6">
      <ReactMarkdown
        skipHtml
        components={{
          a: ({ href, children: label }) => (
            <a href={href} rel="noopener noreferrer nofollow">
              {label}
            </a>
          ),
          img: () => null,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
