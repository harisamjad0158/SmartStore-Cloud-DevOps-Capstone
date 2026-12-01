"use client";

import Image from "next/image";
import { useState } from "react";

interface ProductImageProps {
  src: string;
  alt: string;
  priority?: boolean;
}

export function ProductImage({
  src,
  alt,
  priority = false,
}: ProductImageProps) {
  const [failedSource, setFailedSource] =
    useState<string | null>(null);

  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-slate-50">
      {failedSource === src ? (
        <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-slate-500">
          <span className="text-3xl" aria-hidden="true">
            ▧
          </span>
          <span className="text-xs">
            Product image unavailable
          </span>
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          preload={priority}
          sizes="(max-width: 768px) 50vw, 25vw"
          className="object-contain p-4"
          onError={() => setFailedSource(src)}
        />
      )}
    </div>
  );
}
