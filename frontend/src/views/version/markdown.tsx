import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { isSafeExternalUrl } from "@/lib/asset-url"
import { openExternalUrl } from "@/lib/open-url"

export function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      skipHtml
      disallowedElements={["img"]}
      components={{
        h1: ({ children }) => (
          <h1 className="mb-2 text-sm font-semibold text-foreground">{children}</h1>
        ),
        h2: ({ children }) => (
          <h2 className="mt-3 text-sm font-semibold text-foreground first:mt-0">{children}</h2>
        ),
        h3: ({ children }) => (
          <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {children}
          </h3>
        ),
        p: ({ children }) => (
          <p className="text-[13px] leading-6 text-foreground/90">{children}</p>
        ),
        ul: ({ children }) => (
          <ul className="my-1 space-y-1.5 pl-1">{children}</ul>
        ),
        li: ({ children }) => (
          <li className="relative pl-4 text-[13px] leading-6 text-foreground/85 before:absolute before:left-0 before:top-[10px] before:h-1 before:w-1 before:rounded-full before:bg-foreground/40">
            {children}
          </li>
        ),
        strong: ({ children }) => (
          <strong className="font-semibold text-foreground">{children}</strong>
        ),
        code: ({ children }) => (
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12px] text-foreground">
            {children}
          </code>
        ),
        a: ({ children, href }) => {
          if (!href || !isSafeExternalUrl(href)) return <>{children}</>
          return (
            <a
              href={href}
              onClick={(event) => {
                event.preventDefault()
                openExternalUrl(href)
              }}
              className="text-primary underline underline-offset-2 hover:opacity-80"
            >
              {children}
            </a>
          )
        },
        hr: () => <hr className="my-4 border-border" />,
      }}
    >
      {children}
    </ReactMarkdown>
  )
}
