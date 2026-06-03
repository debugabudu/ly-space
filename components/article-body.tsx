"use client";

import { useEffect, useRef } from "react";
import { openArticleImageLightbox } from "@/components/image-lightbox";

interface ArticleBodyProps {
  html: string;
}

async function hydrateMermaidBlocks(root: HTMLElement) {
  const hosts = root.querySelectorAll<HTMLElement>("[data-mermaid]");
  if (hosts.length === 0) {
    return;
  }

  const mermaid = (await import("mermaid")).default;
  mermaid.initialize({
    startOnLoad: false,
    theme: "neutral",
    securityLevel: "loose",
    fontFamily: "inherit",
  });

  for (const host of hosts) {
    const encoded = host.dataset.mermaid;
    if (!encoded) {
      continue;
    }
    const code = decodeURIComponent(encoded);
    const id = `mermaid-${Math.random().toString(36).slice(2, 10)}`;

    try {
      const { svg } = await mermaid.render(id, code);
      host.innerHTML = `<div class="mermaid-diagram">${svg}</div>`;
      host.removeAttribute("data-mermaid");
      host.classList.remove("mermaid-diagram-host--loading");
    } catch {
      host.classList.add("mermaid-diagram-host--error");
      host.innerHTML = `<pre class="code-panel-fallback"><code>${code
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")}</code></pre>`;
      host.closest("figure")?.classList.add("code-panel--error");
    }
  }
}

function bindArticleImages(root: HTMLElement): () => void {
  const images = root.querySelectorAll<HTMLImageElement>("img");
  const cleanups: Array<() => void> = [];

  images.forEach((img) => {
    img.classList.add("article-image-zoomable");
    if (!img.alt) {
      img.alt = "文章配图";
    }

    const onClick = () => {
      openArticleImageLightbox(img.currentSrc || img.src, img.alt);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onClick();
      }
    };

    img.setAttribute("role", "button");
    img.setAttribute("tabindex", "0");
    img.addEventListener("click", onClick);
    img.addEventListener("keydown", onKeyDown);
    cleanups.push(() => {
      img.removeEventListener("click", onClick);
      img.removeEventListener("keydown", onKeyDown);
      img.removeAttribute("role");
      img.removeAttribute("tabindex");
      img.classList.remove("article-image-zoomable");
    });
  });

  return () => cleanups.forEach((fn) => fn());
}

export function ArticleBody({ html }: ArticleBodyProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) {
      return;
    }

    let cancelled = false;
    const unbindImages = bindArticleImages(root);

    void hydrateMermaidBlocks(root).then(() => {
      if (cancelled) {
        return;
      }
    });

    return () => {
      cancelled = true;
      unbindImages();
    };
  }, [html]);

  return (
    <div
      ref={ref}
      className="article-prose prose prose-stone max-w-full min-w-0 break-words dark:prose-invert prose-headings:scroll-mt-24 prose-headings:break-words"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
