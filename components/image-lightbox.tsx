"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

interface LightboxState {
  src: string;
  alt: string;
}

interface FitSize {
  width: number;
  height: number;
}

const MIN_SCALE = 0.5;
const MAX_SCALE = 3;
const SCALE_STEP = 0.25;

function computeFitSize(naturalWidth: number, naturalHeight: number): FitSize {
  const maxWidth = Math.min(window.innerWidth * 0.96, 1400);
  const maxHeight = window.innerHeight - 112;
  const ratio = Math.min(maxWidth / naturalWidth, maxHeight / naturalHeight, 1);
  return {
    width: Math.round(naturalWidth * ratio),
    height: Math.round(naturalHeight * ratio),
  };
}

export function ImageLightbox() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState<LightboxState | null>(null);
  const [scale, setScale] = useState(1);
  const [fitSize, setFitSize] = useState<FitSize | null>(null);

  const close = useCallback(() => {
    setOpen(null);
    setScale(1);
    setFitSize(null);
  }, []);

  const zoomIn = useCallback(() => {
    setScale((value) => Math.min(MAX_SCALE, value + SCALE_STEP));
  }, []);

  const zoomOut = useCallback(() => {
    setScale((value) => Math.max(MIN_SCALE, value - SCALE_STEP));
  }, []);

  const resetZoom = useCallback(() => {
    setScale(1);
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!open) {
        return;
      }
      if (event.key === "Escape") {
        close();
      }
      if (event.key === "+" || event.key === "=") {
        zoomIn();
      }
      if (event.key === "-") {
        zoomOut();
      }
      if (event.key === "0") {
        resetZoom();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, close, zoomIn, zoomOut, resetZoom]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<LightboxState>).detail;
      if (detail?.src) {
        setOpen(detail);
        setScale(1);
        setFitSize(null);
      }
    };
    window.addEventListener("article-image-open", handler);
    return () => window.removeEventListener("article-image-open", handler);
  }, []);

  const handleImageLoad = useCallback(
    (event: React.SyntheticEvent<HTMLImageElement>) => {
      const img = event.currentTarget;
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        setFitSize(computeFitSize(img.naturalWidth, img.naturalHeight));
      }
    },
    [],
  );

  if (!mounted || !open) {
    return null;
  }

  const displayWidth = fitSize ? Math.round(fitSize.width * scale) : undefined;
  const displayHeight = fitSize ? Math.round(fitSize.height * scale) : undefined;

  return createPortal(
    <div
      className="image-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={open.alt || "图片预览"}
    >
      <button
        type="button"
        className="image-lightbox-backdrop"
        aria-label="关闭预览"
        onClick={close}
      />
      <div className="image-lightbox-toolbar">
        <button type="button" onClick={zoomOut} aria-label="缩小">
          −
        </button>
        <span className="image-lightbox-scale">{Math.round(scale * 100)}%</span>
        <button type="button" onClick={zoomIn} aria-label="放大">
          +
        </button>
        <button type="button" onClick={resetZoom} aria-label="重置缩放">
          1:1
        </button>
        <button type="button" onClick={close} aria-label="关闭">
          关闭
        </button>
      </div>
      <div className="image-lightbox-stage">
        <div
          className="image-lightbox-canvas"
          style={
            displayWidth && displayHeight
              ? { width: displayWidth, height: displayHeight }
              : undefined
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={open.src}
            alt={open.alt}
            className="image-lightbox-img"
            onLoad={handleImageLoad}
            width={displayWidth}
            height={displayHeight}
            draggable={false}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function openArticleImageLightbox(src: string, alt: string) {
  window.dispatchEvent(
    new CustomEvent<LightboxState>("article-image-open", {
      detail: { src, alt },
    }),
  );
}
