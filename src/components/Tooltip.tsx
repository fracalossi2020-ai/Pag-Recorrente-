"use client";

import { ReactNode } from "react";

export default function Tooltip({
  children,
  text,
  position = "top",
}: {
  children: ReactNode;
  text: string;
  position?: "top" | "bottom";
}) {
  return (
    <div className="group/tooltip relative inline-flex">
      {children}
      <div
        className={`pointer-events-none absolute opacity-0 group-hover/tooltip:opacity-100 transition-opacity duration-150 whitespace-nowrap z-50 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-gray-900 text-white shadow-lg dark:bg-gray-100 dark:text-gray-900 ${
          position === "top"
            ? "bottom-full left-1/2 -translate-x-1/2 mb-2"
            : "top-full left-1/2 -translate-x-1/2 mt-2"
        }`}
      >
        {text}
        <div
          className={`absolute w-2 h-2 bg-gray-900 dark:bg-gray-100 rotate-45 ${
            position === "top"
              ? "top-full left-1/2 -translate-x-1/2 -mt-1"
              : "bottom-full left-1/2 -translate-x-1/2 -mb-1"
          }`}
        />
      </div>
    </div>
  );
}
