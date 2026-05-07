"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "group-[.toaster]:border-l-[3px] group-[.toaster]:animate-[toast-slide-in_0.3s_cubic-bezier(0.16,1,0.3,1)_forwards]",
          success: "!border-l-emerald-500 dark:!border-l-emerald-400",
          error: "!border-l-rose-500 dark:!border-l-rose-400",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
