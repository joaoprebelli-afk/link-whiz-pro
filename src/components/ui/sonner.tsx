import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="top-center"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground min-h-[44px]",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground min-h-[44px]",
        },
      }}
      style={{
        // iOS safe area support
        paddingTop: 'env(safe-area-inset-top, 0px)',
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
